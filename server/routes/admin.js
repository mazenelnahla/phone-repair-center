import { requireAdmin } from "../middleware/userSession.js";
import { getVenue } from "./setup.js";
import express from "express";
import bcrypt from "bcryptjs";
import { getDb } from "../db.js";

const router = express.Router();

router.put("/app-name", requireAdmin, async (req, res) => {
  const { nameEn, nameAr, password } = req.body ?? {};
  if (![nameEn, nameAr].every(name => typeof name === "string" && name.trim() && name.length <= 100)) {
    return res.sendStatus(400);
  }
  const db = getDb();
  const admin = db.prepare("SELECT password FROM users WHERE id = ? AND isAdmin = 1").get(req.user.id);
  if (!admin || typeof password !== "string" || !await bcrypt.compare(password, admin.password)) {
    return res.sendStatus(403);
  }

  db.prepare("UPDATE venueSettings SET nameEn = ?, nameAr = ? WHERE id = 1")
    .run(nameEn.trim(), nameAr.trim());
  const venue = getVenue();
  req.app.locals.onVenueConfigured?.(venue);
  res.json({ nameEn: venue.nameEn, nameAr: venue.nameAr });
});

// Reset Database (Admin only, retains admin users & default categories)
router.post("/reset-database", requireAdmin, async (req, res) => {
  try {
    const db = getDb();
    const inputPassword = req.body?.techPassword || req.body?.password;
    if (!inputPassword) {
      return res.status(400).json({ error: "Password verification required" });
    }

    const techHash = process.env.TECH_PASSWORD;
    const authenticated = techHash && await bcrypt.compare(inputPassword, techHash);

    if (!authenticated) {
      console.warn("❌ Admin reset-database authentication failed. Input password did not match TECH_PASSWORD.");
      return res.status(401).json({ error: "Invalid password. Access denied." });
    }

    db.transaction(() => db.exec(`
      UPDATE menuItems SET stock = stock + COALESCE((
        SELECT SUM(sessionOrders.quantity)
        FROM sessionOrders JOIN sessions ON sessions.id = sessionOrders.sessionId
        WHERE sessionOrders.menuItemId = menuItems.id AND COALESCE(sessions.endTime, '') = ''
      ), 0);
      DELETE FROM sessions;
      DELETE FROM sessionOrders;
      DELETE FROM dailyResets;
      DELETE FROM maintenanceLogs;
      DELETE FROM users WHERE isAdmin = 0;
      DROP TABLE IF EXISTS records;
      DROP TABLE IF EXISTS vendorNames;
      DELETE FROM sqlite_sequence WHERE name IN ('sessions', 'records', 'sessionOrders', 'dailyResets', 'maintenanceLogs');
    `)).immediate();

    console.log("🧹 Database successfully reset by Admin. All session records, orders, resets, maintenance logs, and non-admin staff deleted.");
    res.json({ success: true, message: "Database wiped successfully. Admin accounts preserved." });
  } catch (error) {
    console.error("Failed to reset database:", error);
    res.status(500).json({ error: error.message });
  }
});

export default router;
