import express from "express";
import { getDb } from "../db.js";
import { DAY_MS, getMachineId, verifyLicenseKey } from "../utils/licenseCrypto.js";

const router = express.Router();

function getSignedDates({ start, end }) {
  return {
    activatedAt: new Date(start).toISOString(),
    expiresAt: end === null ? null : new Date(end).toISOString(),
  };
}

export function getLicenseStatus() {
  const machineId = getMachineId();
  const db = getDb();
  const row = db.prepare("SELECT licenseKey, activatedAt, expiresAt FROM app_license WHERE id = 1").get();

  if (!row) {
    return {
      licensed: false,
      status: "missing",
      machineId,
    };
  }

  const verification = verifyLicenseKey(row.licenseKey, machineId);
  if (!verification.valid) {
    return {
      licensed: false,
      status: "missing",
      machineId,
    };
  }

  const { payload } = verification;
  const dates = getSignedDates(payload);
  if (row.activatedAt !== dates.activatedAt || row.expiresAt !== dates.expiresAt) {
    return { licensed: false, status: "tampered", machineId, planName: payload.p };
  }

  const now = Date.now();
  const isExpired = payload.end !== null && payload.end <= now;
  const isActive = payload.start <= now && !isExpired;

  return {
    licensed: isActive,
    status: isExpired ? "expired" : isActive ? "active" : "missing",
    machineId,
    planName: payload.p,
    customerName: payload.c || undefined,
    ...dates,
    daysRemaining: payload.end === null ? null : Math.max(0, Math.ceil((payload.end - now) / DAY_MS)),
  };
}

router.get("/status", (_req, res) => {
  res.set("Cache-Control", "no-store");
  try {
    const status = getLicenseStatus();
    res.json(res.locals.localAddresses ? {
      ...status,
      isHost: false,
      machineId: "",
      customerName: undefined,
    } : status);
  } catch (err) {
    console.error("License status error:", err);
    res.status(500).json({ error: "Failed to check license status" });
  }
});

router.post("/activate", (req, res) => {
  try {
    const { licenseKey } = req.body || {};
    const machineId = getMachineId();
    const result = verifyLicenseKey(licenseKey, machineId);

    if (!result.valid) {
      return res.status(400).json({ error: result.reason });
    }

    const { payload } = result;
    const now = Date.now();
    if (payload.start > now) {
      return res.status(400).json({ error: "Subscription has not started" });
    }
    if (payload.end !== null && payload.end <= now) {
      return res.status(400).json({ error: "Subscription has expired" });
    }

    const { activatedAt, expiresAt } = getSignedDates(payload);
    const db = getDb();
    db.prepare(
      `INSERT INTO app_license (id, licenseKey, planName, customerName, machineId, activatedAt, expiresAt, status)
       VALUES (1, ?, ?, ?, ?, ?, ?, 'active')
       ON CONFLICT(id) DO UPDATE SET
         licenseKey = excluded.licenseKey,
         planName = excluded.planName,
         customerName = excluded.customerName,
         machineId = excluded.machineId,
         activatedAt = excluded.activatedAt,
         expiresAt = excluded.expiresAt,
         status = 'active'`
    ).run(
      licenseKey.trim(),
      payload.p,
      payload.c || null,
      payload.m || machineId,
      activatedAt,
      expiresAt
    );

    res.json(getLicenseStatus());
  } catch (err) {
    console.error("License activation error:", err);
    res.status(500).json({ error: "Failed to activate license" });
  }
});

export default router;
