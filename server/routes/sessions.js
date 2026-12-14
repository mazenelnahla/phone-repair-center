import express from "express";
import { getDb } from "../db.js";
import { formatSession } from "../utils/sessionMapper.js";

const router = express.Router();

const paymentError = "Enter a valid amount paid.";
const phoneError = "Customer phone number must be 11 digits starting with 01.";
const categoryError = "Repair category must be text up to 80 characters.";

function isValidRepairCategory(category) {
  return typeof category === "string" && category.trim().length <= 80;
}

function isValidCustomerPhone(phone) {
  return phone === "" || (typeof phone === "string" && phone.length === 11 && /^01[0-9]{9}$/.test(phone));
}

function isValidPayment(paidPiastres) {
  return Number.isSafeInteger(paidPiastres) && paidPiastres >= 0;
}

const getSessionsHandler = (req, res) => {
  try {
    const db = getDb();
    const rows = db.prepare("SELECT * FROM sessions ORDER BY id DESC").all();
    res.json(rows.map(formatSession));
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

router.get("/sessions", getSessionsHandler);
router.get("/records", getSessionsHandler);

const createSessionHandler = (req, res) => {
  try {
    const db = getDb();
    const paidPiastres = req.body.paidPiastres ?? null;
    if (paidPiastres !== null && !isValidPayment(paidPiastres)) {
      return res.status(400).json({ error: paymentError });
    }
    const startTime = req.body.startTime || req.body.Date_in || "";
    const customerName = req.body.customerName || req.body.CustomerName || "";
    const customerPhone = req.body.customerPhone ?? req.body.CustomerPhoneNumber ?? "";
    if (!isValidCustomerPhone(customerPhone)) return res.status(400).json({ error: phoneError });
    const { repairCategory = "" } = req.body;
    if (!isValidRepairCategory(repairCategory)) return res.status(400).json({ error: categoryError });
    const requestedBrand = req.body.stationType || req.body.Device_Type || "";
    const requestedModel = req.body.stationName || req.body.VendorName || "";
    const gameType = req.body.gameType || req.body.ModelName || "";
    const sessionNotes = req.body.sessionNotes || req.body.issue || "";
    const hourlyRate = req.body.hourlyRate || req.body.MaintinancePrice || "";
    const endTime = req.body.endTime !== undefined ? req.body.endTime : req.body.Date_out;
    const staffMember = req.body.staffMember !== undefined ? req.body.staffMember : req.body.DoneBy;
    const notes = req.body.notes !== undefined ? req.body.notes : req.body.Notes;

    const saveRepair = db.transaction(() => {
      const brand = typeof requestedBrand === "string" ? requestedBrand.trim() : "";
      const catalogBrand = brand && db.prepare(
        "SELECT name FROM phoneBrands WHERE name = ? AND active = 1"
      ).pluck().get(brand);
      const model = typeof requestedModel === "string" ? requestedModel.trim() : "";
      const stationType = catalogBrand || brand;

      let stationName = model;
      if ((catalogBrand || !brand) && model) {
        const existing = db.prepare(`
          SELECT name FROM stations
          WHERE stationType = ? COLLATE NOCASE AND name = ? COLLATE NOCASE
          ORDER BY id LIMIT 1
        `).pluck().get(stationType, model);
        if (!existing) {
          db.prepare("INSERT INTO stations (stationType, name) VALUES (?, ?)").run(stationType, model);
        }
        stationName = existing ?? model;
      }

      const info = db.prepare(`
        INSERT INTO sessions (startTime, customerName, customerPhone, repairCategory, stationType,
          stationName, gameType, sessionNotes, hourlyRate, endTime, staffMember, notes, paidPiastres)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        startTime,
        customerName,
        customerPhone,
        repairCategory.trim(),
        stationType,
        stationName,
        gameType,
        sessionNotes,
        hourlyRate,
        endTime,
        staffMember,
        notes,
        paidPiastres
      );

      return db.prepare("SELECT * FROM sessions WHERE id = ?").get(info.lastInsertRowid);
    });
    const insertedRow = saveRepair.immediate();
    res.json(formatSession(insertedRow));
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

router.post("/sessions", createSessionHandler);
router.post("/records", createSessionHandler);

router.put("/sessions/:id/payment", (req, res) => {
  const { paidPiastres } = req.body ?? {};
  if (!isValidPayment(paidPiastres)) {
    return res.status(400).json({ error: paymentError });
  }

  const db = getDb();
  const ticket = db.prepare(`
    UPDATE sessions SET paidPiastres = ? WHERE id = ? RETURNING *
  `).get(paidPiastres, req.params.id);
  if (!ticket) return res.status(404).json({ error: "Repair ticket not found." });
  res.json(formatSession(ticket));
});

router.put("/sessions/:id/archive", (req, res) => {
  const { archived } = req.body ?? {};
  if (typeof archived !== "boolean") {
    return res.status(400).json({ error: "Provide an archive status." });
  }

  const db = getDb();
  const ticket = db.prepare(`
    UPDATE sessions
    SET archivedAt = CASE WHEN ? THEN COALESCE(archivedAt, ?) ELSE NULL END
    WHERE id = ? AND TRIM(COALESCE(endTime, '')) = ''
    RETURNING *
  `).get(Number(archived), new Date().toISOString(), req.params.id);
  if (ticket) return res.json(formatSession(ticket));
  if (!db.prepare("SELECT 1 FROM sessions WHERE id = ?").get(req.params.id)) {
    return res.status(404).json({ error: "Repair ticket not found." });
  }
  res.status(409).json({ error: "This repair ticket is already closed." });
});

router.put("/sessions/:id/pickup/draft", (req, res) => {
  const { labor, repairService, repairComment } = req.body ?? {};
  if (!Number.isSafeInteger(labor) || labor < 0) {
    return res.status(400).json({ error: "Enter the labor charge in whole EGP." });
  }
  if ((repairService !== undefined && typeof repairService !== "string") ||
      (repairComment !== undefined && typeof repairComment !== "string")) {
    return res.status(400).json({ error: "Enter valid repair details." });
  }

  const db = getDb();
  const ticket = db.prepare(`
    UPDATE sessions
    SET hourlyRate = ?, gameType = COALESCE(?, gameType), notes = COALESCE(?, notes)
    WHERE id = ? AND archivedAt IS NULL AND TRIM(COALESCE(endTime, '')) = ''
    RETURNING *
  `).get(String(labor), repairService?.trim() ?? null, repairComment?.trim() ?? null, req.params.id);
  if (ticket) return res.json(formatSession(ticket));
  const existing = db.prepare("SELECT archivedAt FROM sessions WHERE id = ?").get(req.params.id);
  if (!existing) return res.status(404).json({ error: "Repair ticket not found." });
  res.status(409).json({ error: existing.archivedAt
    ? "Return this repair ticket to Current Devices before pickup."
    : "This repair ticket is already closed." });
});

router.post("/sessions/:id/pickup", (req, res) => {
  const { labor, repairService, repairComment } = req.body ?? {};
  if (!Number.isSafeInteger(labor) || labor < 0) {
    return res.status(400).json({ error: "Enter the labor charge in whole EGP." });
  }
  if (repairService !== undefined && (typeof repairService !== "string" || !repairService.trim())) {
    return res.status(400).json({ error: "Enter the repair service performed." });
  }
  if (repairComment !== undefined && typeof repairComment !== "string") {
    return res.status(400).json({ error: "Enter a valid repair comment." });
  }

  const db = getDb();
  const pickup = db.transaction((id) => {
    const ticket = db.prepare("SELECT * FROM sessions WHERE id = ?").get(id);
    if (!ticket || ticket.endTime?.trim() || ticket.archivedAt) return ticket;

    const { total } = db.prepare(
      "SELECT COALESCE(SUM(price * quantity), 0) AS total FROM sessionOrders WHERE sessionId = ?"
    ).get(id);
    const endTime = new Date().toISOString();
    const hourlyRate = (labor + total).toFixed(2);
    const service = repairService?.trim() ?? ticket.gameType;
    const notes = repairComment?.trim() ?? ticket.notes;
    db.prepare("UPDATE sessions SET endTime = ?, hourlyRate = ?, gameType = ?, notes = ? WHERE id = ?")
      .run(endTime, hourlyRate, service, notes, id);
    return { ...ticket, endTime, hourlyRate, gameType: service, notes };
  });

  const ticket = pickup.immediate(req.params.id);
  if (!ticket) return res.sendStatus(404);
  if (ticket.archivedAt) {
    return res.status(409).json({ error: "Return this repair ticket to Current Devices before pickup." });
  }
  res.json(formatSession(ticket));
});

const updateSessionHandler = (req, res) => {
  try {
    const db = getDb();
    const body = req.body;
    const updateData = {};
    if (body.startTime !== undefined || body.Date_in !== undefined) updateData.startTime = body.startTime || body.Date_in;
    if (body.customerName !== undefined || body.CustomerName !== undefined) updateData.customerName = body.customerName || body.CustomerName;
    if (body.customerPhone !== undefined || body.CustomerPhoneNumber !== undefined) {
      const customerPhone = body.customerPhone ?? body.CustomerPhoneNumber;
      if (!isValidCustomerPhone(customerPhone)) return res.status(400).json({ error: phoneError });
      updateData.customerPhone = customerPhone;
    }
    if (body.repairCategory !== undefined) {
      if (!isValidRepairCategory(body.repairCategory)) return res.status(400).json({ error: categoryError });
      updateData.repairCategory = body.repairCategory.trim();
    }
    if (body.stationType !== undefined || body.Device_Type !== undefined) updateData.stationType = body.stationType ?? body.Device_Type;
    if (body.stationName !== undefined || body.VendorName !== undefined) updateData.stationName = body.stationName || body.VendorName;
    if (body.gameType !== undefined || body.ModelName !== undefined) updateData.gameType = body.gameType || body.ModelName;
    if (body.sessionNotes !== undefined || body.issue !== undefined) updateData.sessionNotes = body.sessionNotes || body.issue;
    if (body.hourlyRate !== undefined || body.MaintinancePrice !== undefined) updateData.hourlyRate = body.hourlyRate || body.MaintinancePrice;
    if (body.endTime !== undefined || body.Date_out !== undefined) {
      updateData.endTime = body.endTime !== undefined ? body.endTime : body.Date_out;
      if (String(updateData.endTime ?? "").trim()) updateData.archivedAt = null;
    }
    if (body.staffMember !== undefined || body.DoneBy !== undefined) updateData.staffMember = body.staffMember !== undefined ? body.staffMember : body.DoneBy;
    if (body.notes !== undefined || body.Notes !== undefined) updateData.notes = body.notes !== undefined ? body.notes : body.Notes;

    const fields = Object.keys(updateData);
    if (fields.length > 0) {
      const setClause = fields.map((f) => `${f} = ?`).join(", ");
      const values = fields.map((f) => updateData[f]);
      const stmt = db.prepare(`UPDATE sessions SET ${setClause} WHERE id = ?`);
      stmt.run(...values, req.params.id);
    }

    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

router.put("/sessions/:id", updateSessionHandler);
router.put("/records/:id", updateSessionHandler);

const deleteSessionHandler = (req, res) => {
  try {
    const db = getDb();
    const deleteRepair = db.transaction((id) => {
      const ticket = db.prepare("SELECT endTime FROM sessions WHERE id = ?").get(id);
      if (!ticket) return;
      if (!ticket.endTime) {
        db.prepare(`
          UPDATE menuItems SET stock = stock + (
            SELECT SUM(quantity) FROM sessionOrders WHERE sessionId = ? AND menuItemId = menuItems.id
          )
          WHERE id IN (SELECT menuItemId FROM sessionOrders WHERE sessionId = ?)
        `).run(id, id);
      }
      db.prepare("DELETE FROM sessionOrders WHERE sessionId = ?").run(id);
      db.prepare("DELETE FROM sessions WHERE id = ?").run(id);
    });
    deleteRepair.immediate(req.params.id);
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

router.delete("/sessions/:id", deleteSessionHandler);
router.delete("/records/:id", deleteSessionHandler);

export default router;
