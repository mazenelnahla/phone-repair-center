import express from "express";
import bcrypt from "bcryptjs";
import { v4 as uuidv4 } from "uuid";
import { getDb, loginTaken } from "../db.js";
import { endUserSession, requireUserSession, startUserSession } from "../middleware/userSession.js";

const router = express.Router();

router.post("/register", async (req, res) => {
  try {
    const db = getDb();
    const { name, password } = req.body;
    const email = typeof req.body.email === "string" ? req.body.email.trim() : "";

    // Validate input
    if (!email || !name || !password) {
      return res.status(400).json({ error: "Missing required fields" });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    if (loginTaken(email)) {
      return res.status(409).json({ error: "User already exists" });
    }
    const userId = uuidv4();
    const now = new Date().toISOString();

    // Create user
    db.prepare(
      "INSERT INTO users (id, email, name, password, isAdmin, createdAt, updatedAt) VALUES (?, ?, ?, ?, ?, ?, ?)"
    ).run(userId, email, name, hashedPassword, 0, now, now);

    res.status(201).json({
      id: userId,
      email,
      name,
      isAdmin: false,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.post("/login", async (req, res) => {
  try {
    const db = getDb();
    const { password } = req.body;
    const email = typeof req.body.email === "string" ? req.body.email.trim() : "";

    // Validate input
    if (!email || !password) {
      return res.status(400).json({ error: "Missing email or password" });
    }

    // Legacy accounts differing only by case must still use their exact spelling.
    const matches = db.prepare("SELECT * FROM users WHERE login_key(email) = login_key(?)").all(email);
    const user = matches.length === 1 ? matches[0] : matches.find(row => row.email === email);
    if (!user) {
      return res.status(401).json({ error: "Invalid credentials" });
    }

    // Compare password
    const passwordMatch = await bcrypt.compare(password, user.password);
    if (!passwordMatch) {
      return res.status(401).json({ error: "Invalid credentials" });
    }

    startUserSession(req, res, user.id);
    const sessionId = uuidv4();

    res.json({
      sessionId,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        isAdmin: user.isAdmin === 1,
      },
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.post("/logout", (req, res) => {
  endUserSession(req, res);
  res.json({ success: true });
});

router.get("/session", requireUserSession, (req, res) => {
  res.json({ ...req.user, isAdmin: req.user.isAdmin === 1 });
});

export default router;
