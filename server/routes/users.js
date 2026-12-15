import express from "express";
import bcrypt from "bcryptjs";
import { v4 as uuidv4 } from "uuid";
import { getDb, loginTaken } from "../db.js";
import { requireAdmin, requireUserSession } from "../middleware/userSession.js";

const router = express.Router();

router.get("/", requireAdmin, (req, res) => {
  try {
    const db = getDb();
    const users = db
      .prepare("SELECT id, email, name, isAdmin, createdAt, updatedAt FROM users ORDER BY createdAt DESC")
      .all();
    res.json(users.map((u) => ({ ...u, isAdmin: u.isAdmin === 1 })));
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.post("/", requireAdmin, async (req, res) => {
  try {
    const db = getDb();
    const { name, password, isAdmin } = req.body;
    const email = typeof req.body.email === "string" ? req.body.email.trim() : "";

    if (!email || !name || !password) {
      return res.status(400).json({ error: "Missing required fields" });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    if (loginTaken(email)) {
      return res.status(409).json({ error: "This username or email is already in use" });
    }
    const userId = uuidv4();
    const now = new Date().toISOString();
    const adminVal = isAdmin ? 1 : 0;

    db.prepare(
      "INSERT INTO users (id, email, name, password, isAdmin, createdAt, updatedAt) VALUES (?, ?, ?, ?, ?, ?, ?)"
    ).run(userId, email, name, hashedPassword, adminVal, now, now);

    res.status(201).json({
      id: userId,
      email,
      name,
      isAdmin: adminVal === 1,
      createdAt: now,
      updatedAt: now,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.put("/:id", requireUserSession, async (req, res) => {
  const admin = req.user.isAdmin === 1;
  if (!admin && req.user.id !== req.params.id) return res.status(403).json({ error: "Administrator access is required." });
  try {
    const db = getDb();
    const { name, isAdmin, password } = req.body;
    const email = typeof req.body.email === "string" ? req.body.email.trim() : "";
    const nextRole = admin && typeof isAdmin === "boolean" ? Number(isAdmin) : null;
    const now = new Date().toISOString();

    if (!email) return res.status(400).json({ error: "Missing username or email" });
    const hashedPassword = password?.trim() ? await bcrypt.hash(password, 10) : null;
    if (loginTaken(email, req.params.id)) {
      return res.status(409).json({ error: "This username or email is already in use" });
    }

    if (hashedPassword) {
      db.prepare(
        "UPDATE users SET name = ?, email = ?, isAdmin = COALESCE(?, isAdmin), password = ?, updatedAt = ? WHERE id = ?"
      ).run(name, email, nextRole, hashedPassword, now, req.params.id);
    } else {
      db.prepare(
        "UPDATE users SET name = ?, email = ?, isAdmin = COALESCE(?, isAdmin), updatedAt = ? WHERE id = ?"
      ).run(name, email, nextRole, now, req.params.id);
    }

    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.put("/:id/role", requireAdmin, (req, res) => {
  try {
    const db = getDb();
    const { isAdmin } = req.body;
    const now = new Date().toISOString();
    const adminVal = isAdmin ? 1 : 0;

    db.prepare("UPDATE users SET isAdmin = ?, updatedAt = ? WHERE id = ?").run(
      adminVal,
      now,
      req.params.id
    );

    res.json({ success: true, isAdmin: adminVal === 1 });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.delete("/:id", requireAdmin, (req, res) => {
  try {
    const db = getDb();
    db.prepare("DELETE FROM users WHERE id = ?").run(req.params.id);
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
