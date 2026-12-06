import express from "express";
import { getDb } from "../db.js";

const router = express.Router();

router.get("/phone-brands", (_req, res) => {
  const brands = getDb().prepare(
    "SELECT name FROM phoneBrands WHERE active = 1 ORDER BY name = 'Other', name COLLATE NOCASE"
  ).pluck().all();
  res.json(brands);
});

router.post("/phone-brands", (req, res) => {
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

router.delete("/phone-brands/:name", (req, res) => {
  const db = getDb();
  const result = db.prepare(`
    UPDATE phoneBrands SET active = 0
    WHERE name = ? AND active = 1
      AND (SELECT COUNT(*) FROM phoneBrands WHERE active = 1) > 1
  `).run(req.params.name);

  const brand = db.prepare("SELECT active FROM phoneBrands WHERE name = ?").get(req.params.name);
  if (!result.changes && brand?.active) return res.sendStatus(409);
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
    const { id, name, stationType } = req.body;
    if (id) {
      db.prepare("UPDATE stations SET name = ?, stationType = ? WHERE id = ?").run(
        name,
        stationType || "PS5 Station",
        id
      );
      res.json({ id, name, stationType: stationType || "PS5 Station" });
    } else {
      const info = db
        .prepare("INSERT INTO stations (name, stationType) VALUES (?, ?)")
        .run(name, stationType || "PS5 Station");
      res.json({ id: Number(info.lastInsertRowid), name, stationType: stationType || "PS5 Station" });
    }
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

router.post("/stations", saveStationHandler);
router.post("/vendors", saveStationHandler);

const deleteStationHandler = (req, res) => {
  try {
    const db = getDb();
    db.prepare("DELETE FROM stations WHERE id = ?").run(req.params.id);
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

router.delete("/stations/:id", deleteStationHandler);
router.delete("/vendors/:id", deleteStationHandler);

export default router;
