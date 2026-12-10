import express from "express";
import { getDb } from "../db.js";
import { requireAdmin, requireUserSession } from "../middleware/userSession.js";

const router = express.Router();

router.get("/catalog", requireUserSession, (_req, res) => {
  res.json(getDb().prepare("SELECT id, name, price FROM menuItems ORDER BY name").all());
});

router.get("/", requireAdmin, (req, res) => {
  try {
    const db = getDb();
    const items = db.prepare("SELECT * FROM menuItems ORDER BY name").all();
    res.json(items);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.post("/", requireAdmin, (req, res) => {
  try {
    const db = getDb();
    const { name, category = "Part", price = 0, stock = 0 } = req.body;
    if (typeof name !== "string" || !name.trim() || !Number.isFinite(price) || price < 0 ||
        !Number.isSafeInteger(stock) || stock < 0) {
      return res.status(400).json({ error: "Enter a part name, valid price, and non-negative whole stock count." });
    }
    const info = db.prepare("INSERT INTO menuItems (name, category, price, stock) VALUES (?, ?, ?, ?)")
      .run(name.trim(), category || "Part", price, stock);
    res.json(db.prepare("SELECT * FROM menuItems WHERE id = ?").get(info.lastInsertRowid));
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.put("/:id", requireAdmin, (req, res) => {
  try {
    const db = getDb();
    const { name, category, price } = req.body;
    db.prepare("UPDATE menuItems SET name = ?, category = ?, price = ? WHERE id = ?").run(name, category, price, req.params.id);
    res.json({ success: true, id: Number(req.params.id), name, category, price });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.patch("/:id/stock", requireAdmin, (req, res) => {
  const { stock, expectedStock } = req.body;
  if (!Number.isSafeInteger(stock) || stock < 0 || !Number.isSafeInteger(expectedStock) || expectedStock < 0) {
    return res.status(400).json({ error: "Enter a non-negative whole stock count." });
  }
  const changed = getDb().prepare("UPDATE menuItems SET stock = ? WHERE id = ? AND stock = ?")
    .run(stock, req.params.id, expectedStock);
  if (!changed.changes) {
    return res.status(409).json({ error: "Stock changed since you opened this form. Check the current count and try again." });
  }
  res.json({ stock });
});

router.delete("/:id", requireAdmin, (req, res) => {
  try {
    const db = getDb();
    db.prepare("DELETE FROM menuItems WHERE id = ?").run(req.params.id);
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
