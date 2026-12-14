import express from "express";
import { getDb } from "../db.js";
import { requireAdmin } from "../middleware/userSession.js";

const router = express.Router();

const brandPaths = ["/device-brands", "/phone-brands"];

router.get(brandPaths, (_req, res) => {
  const brands = getDb().prepare(
    "SELECT name FROM phoneBrands WHERE active = 1 ORDER BY name = 'Other', name COLLATE NOCASE"
  ).pluck().all();
  res.json(brands);
});

router.post(brandPaths, requireAdmin, (req, res) => {
  const name = typeof req.body?.name === "string" ? req.body.name.trim() : "";
  if (!name || name.length > 80) return res.sendStatus(400);

  const brand = getDb().prepare(`
    INSERT INTO phoneBrands (name) VALUES (?)
    ON CONFLICT (name) DO UPDATE SET active = 1 WHERE active = 0
    RETURNING name
  `).get(name);
  if (!brand) return res.sendStatus(409);
  res.status(201).json(brand);
});

router.delete(brandPaths.map((path) => `${path}/:name`), requireAdmin, (req, res) => {
  getDb().prepare("UPDATE phoneBrands SET active = 0 WHERE name = ?").run(req.params.name);
  res.sendStatus(204);
});

const getStationsHandler = (req, res) => {
  try {
    const db = getDb();
    const stations = db.prepare("SELECT * FROM stations ORDER BY name").all();
    res.json(stations);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

router.get("/stations", getStationsHandler);
router.get("/vendors", getStationsHandler);

const saveStationHandler = (req, res) => {
  try {
    const db = getDb();
    const { id, name, stationType = "" } = req.body;
    if (id) {
      db.prepare("UPDATE stations SET name = ?, stationType = ? WHERE id = ?").run(
        name,
        stationType,
        id
      );
      res.json({ id, name, stationType });
    } else {
      const info = db
        .prepare("INSERT INTO stations (name, stationType) VALUES (?, ?)")
        .run(name, stationType);
      res.json({ id: Number(info.lastInsertRowid), name, stationType });
    }
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

router.post("/stations", requireAdmin, saveStationHandler);
router.post("/vendors", requireAdmin, saveStationHandler);

const deleteStationHandler = (req, res) => {
  try {
    const db = getDb();
    db.prepare("DELETE FROM stations WHERE id = ?").run(req.params.id);
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

router.delete("/stations/:id", requireAdmin, deleteStationHandler);
router.delete("/vendors/:id", requireAdmin, deleteStationHandler);

export default router;
