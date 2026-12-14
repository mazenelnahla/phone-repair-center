import { createHash, randomBytes } from "node:crypto";
import { getDb } from "../db.js";

const sessionCookie = "repair_session";
const sessionLifetime = 30 * 24 * 60 * 60 * 1000;
const cookieOptions = { httpOnly: true, sameSite: "strict", path: "/" };

function getToken(req) {
  return req.get("cookie")?.match(/(?:^|;\s*)repair_session=([0-9a-f]{64})(?:;|$)/)?.[1];
}

function hashToken(token) {
  return createHash("sha256").update(token).digest("hex");
}

export function startUserSession(req, res, userId) {
  const token = randomBytes(32).toString("hex");
  const now = Date.now();
  getDb().transaction(() => {
    getDb().prepare("DELETE FROM authSessions WHERE expiresAt <= ?").run(now);
    getDb().prepare("INSERT INTO authSessions (tokenHash, userId, expiresAt) VALUES (?, ?, ?)")
      .run(hashToken(token), userId, now + sessionLifetime);
  })();
  res.cookie(sessionCookie, token, { ...cookieOptions, secure: req.secure, maxAge: sessionLifetime });
}

export function endUserSession(req, res) {
  const token = getToken(req);
  if (token) getDb().prepare("DELETE FROM authSessions WHERE tokenHash = ?").run(hashToken(token));
  res.clearCookie(sessionCookie, { ...cookieOptions, secure: req.secure });
}

export function requireUserSession(req, res, next) {
  if (req.user) return next();
  const token = getToken(req);
  const user = token && getDb().prepare(`
    SELECT users.id, users.name, users.email, users.isAdmin
    FROM authSessions JOIN users ON users.id = authSessions.userId
    WHERE authSessions.tokenHash = ? AND authSessions.expiresAt > ?
  `).get(hashToken(token), Date.now());
  if (!user) return res.status(401).json({ error: "Sign in again to continue." });
  req.user = user;
  next();
}

export function requireAdmin(req, res, next) {
  requireUserSession(req, res, () => {
    if (req.user.isAdmin !== 1) return res.status(403).json({ error: "Administrator access is required." });
    next();
  });
}
