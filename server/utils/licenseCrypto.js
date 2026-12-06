import crypto from "crypto";
import os from "os";
import fs from "fs";
import path from "path";
import { dataDir } from "./dataDirectory.js";
import { LICENSE_PUBLIC_KEY } from "./licensePublicKey.js";

export const DAY_MS = 24 * 60 * 60 * 1000;

export function getMachineId() {
  const machineFile = path.join(dataDir, "machine.id");

  try {
    if (fs.existsSync(machineFile)) {
      const saved = fs.readFileSync(machineFile, "utf8").trim();
      if (saved) return saved;
    }
  } catch {
    // ignore read errors
  }

  const nets = os.networkInterfaces();
  const macs = Object.values(nets)
    .flat()
    .filter((n) => n && !n.internal && n.mac && n.mac !== "00:00:00:00:00:00")
    .map((n) => n.mac)
    .sort()
    .join(",");

  const raw = `${os.hostname()}|${os.platform()}|${os.arch()}|${macs}`;
  const hash = crypto
    .createHash("sha256")
    .update(raw)
    .digest("hex")
    .slice(0, 16)
    .toUpperCase();
  const formatted = hash.match(/.{1,4}/g).join("-");

  try {
    if (!fs.existsSync(dataDir)) {
      fs.mkdirSync(dataDir, { recursive: true });
    }
    fs.writeFileSync(machineFile, formatted, "utf8");
  } catch {
    // ignore write errors
  }

  return formatted;
}

export function verifyLicenseKey(key, currentMachineId) {
  if (!key || typeof key !== "string") {
    return { valid: false, reason: "License key is required" };
  }

  const trimmed = key.trim();
  const parts = trimmed.split(".");
  if (parts.length !== 3 || parts[0] !== "PS2") {
    return { valid: false, reason: "Invalid license key format" };
  }

  const [, encoded, sig] = parts;
  if (!crypto.verify(null, Buffer.from(`PS2.${encoded}`), LICENSE_PUBLIC_KEY, Buffer.from(sig, "base64url"))) {
    return { valid: false, reason: "Invalid license signature" };
  }

  let payload;
  try {
    payload = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8"));
  } catch {
    return { valid: false, reason: "Corrupted license payload" };
  }

  if (
    !payload ||
    typeof payload.p !== "string" ||
    !isTimestamp(payload.start) ||
    (payload.end !== null && (!isTimestamp(payload.end) || payload.end <= payload.start))
  ) {
    return { valid: false, reason: "Incomplete or invalid license dates" };
  }

  if (payload.m && currentMachineId && payload.m !== currentMachineId) {
    return {
      valid: false,
      reason: "License key is bound to a different machine",
    };
  }

  return { valid: true, payload };
}

function isTimestamp(value) {
  return Number.isSafeInteger(value) && Number.isFinite(new Date(value).getTime());
}
