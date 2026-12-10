import express from "express";
import { getDb } from "../db.js";
import { requireAdmin } from "../middleware/userSession.js";

const router = express.Router();

function changeStock(db, menuItemId, quantityUsed) {
  if (!quantityUsed) return true;
  const result = db.prepare(
    "UPDATE menuItems SET stock = stock - ? WHERE id = ? AND stock >= ?"
  ).run(quantityUsed, menuItemId, quantityUsed);
  // A removed catalog item has no inventory to credit.
  return quantityUsed < 0 || result.changes > 0;
}

router.get("/:sessionId", (req, res) => {
  const orders = getDb().prepare(
    "SELECT * FROM sessionOrders WHERE sessionId = ? ORDER BY id"
  ).all(req.params.sessionId);
  res.json(orders.map((order) => ({ ...order, recordId: order.sessionId })));
});

router.post("/", requireAdmin, (req, res) => {
  const { recordId, sessionId, menuItemId, itemName, quantity = 1 } = req.body;
  const ticketId = Number(sessionId || recordId);
  if (!Number.isSafeInteger(ticketId) || ticketId < 1 ||
      !Number.isSafeInteger(quantity) || quantity < 1 ||
      (menuItemId == null ? typeof itemName !== "string" : !Number.isSafeInteger(menuItemId))) {
    return res.status(400).json({ error: "Choose a catalog part and a valid quantity." });
  }

  const db = getDb();
  const addPart = db.transaction(() => {
    const ticket = db.prepare("SELECT endTime, archivedAt FROM sessions WHERE id = ?").get(ticketId);
    if (!ticket) return { status: 404, error: "Repair ticket not found." };
    if (ticket.endTime?.trim()) return { status: 409, error: "This repair ticket is closed." };
    if (ticket.archivedAt) {
      return { status: 409, error: "Return this repair ticket to Current Devices before adding parts." };
    }

    const part = menuItemId == null
      ? db.prepare("SELECT * FROM menuItems WHERE name = ?").get(itemName)
      : db.prepare("SELECT * FROM menuItems WHERE id = ?").get(menuItemId);
    if (!part) return { status: 404, error: "This part is no longer in the catalog." };
    if (!changeStock(db, part.id, quantity)) return { status: 409, error: "Not enough stock for this part." };

    const existing = db.prepare(
      "SELECT * FROM sessionOrders WHERE sessionId = ? AND menuItemId = ? ORDER BY id LIMIT 1"
    ).get(ticketId, part.id);
    if (existing) {
      const updated = db.prepare(
        "UPDATE sessionOrders SET quantity = quantity + ? WHERE id = ? RETURNING *"
      ).get(quantity, existing.id);
      return { status: 200, order: updated };
    }

    const order = db.prepare(`
      INSERT INTO sessionOrders (sessionId, recordId, menuItemId, itemName, quantity, price, createdAt)
      VALUES (?, ?, ?, ?, ?, ?, ?) RETURNING *
    `).get(ticketId, ticketId, part.id, part.name, quantity, part.price, new Date().toISOString());
    return { status: 200, order };
  });
  const { status, order, error } = addPart.immediate();
  res.status(status).json(error ? { error } : order);
});

function updateOrder(req, res, quantity, expectedQuantity) {
  if (!Number.isSafeInteger(quantity) || quantity < 0 ||
      (expectedQuantity !== undefined && (!Number.isSafeInteger(expectedQuantity) || expectedQuantity < 1))) {
    return res.status(400).json({ error: "Enter a valid quantity." });
  }

  const db = getDb();
  const updatePart = db.transaction(() => {
    const order = db.prepare(`
      SELECT sessionOrders.*, sessions.endTime
      FROM sessionOrders JOIN sessions ON sessions.id = sessionOrders.sessionId
      WHERE sessionOrders.id = ?
    `).get(req.params.id);
    if (!order) return { status: 404, error: "Part not found on this ticket." };
    if (order.endTime) return { status: 409, error: "This repair ticket is closed." };
    if (expectedQuantity !== undefined && expectedQuantity !== order.quantity) {
      return { status: 409, error: "The ticket quantity changed. Check the current quantity and try again." };
    }

    const difference = quantity - order.quantity;
    if (difference > 0 && order.menuItemId == null) {
      return { status: 409, error: "Add more of this part from the catalog." };
    }
    if (order.menuItemId != null && !changeStock(db, order.menuItemId, difference)) {
      return { status: 409, error: "Not enough stock for this part." };
    }

    if (quantity === 0) {
      db.prepare("DELETE FROM sessionOrders WHERE id = ?").run(order.id);
    } else {
      db.prepare("UPDATE sessionOrders SET quantity = ? WHERE id = ?").run(quantity, order.id);
    }
    return { status: 200 };
  });
  const { status, error } = updatePart.immediate();
  res.status(status).json(error ? { error } : { success: true, quantity, deleted: quantity === 0 });
}

router.put("/:id", requireAdmin, (req, res) => updateOrder(req, res, req.body.quantity, req.body.expectedQuantity));
router.delete("/:id", requireAdmin, (req, res) => updateOrder(req, res, 0));

export default router;
