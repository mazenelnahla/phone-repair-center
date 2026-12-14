import express from "express";
import { once } from "node:events";
import path from "node:path";
import { initializeDatabase } from "./db.js";

import dbRouter from "./routes/db.js";
import sessionsRouter from "./routes/sessions.js";
import stationsRouter from "./routes/stations.js";
import menuRouter from "./routes/menu.js";
import ordersRouter from "./routes/orders.js";
import maintenanceRouter from "./routes/maintenance.js";
import resetsRouter from "./routes/resets.js";
import authRouter from "./routes/auth.js";
import usersRouter from "./routes/users.js";
import { createSetupRouter, getVenue } from "./routes/setup.js";
import adminRouter from "./routes/admin.js";
import licenseRouter from "./routes/license.js";
import { licenseGuardMiddleware } from "./middleware/licenseGuard.js";
import { requireUserSession } from "./middleware/userSession.js";
import { getLocalAddresses } from "./utils/localNetwork.js";

export async function startServer({ port, host, staticDir, desktopToken, onVenueConfigured, behindLocalProxy = false }) {
  const app = express();
  app.locals.onVenueConfigured = onVenueConfigured;
  if (behindLocalProxy) app.set("trust proxy", "loopback");

  app.use((req, res, next) => {
    const peer = req.ip?.replace(/^::ffff:/, "");
    const isHost = peer === "::1" || peer?.startsWith("127.");
    if (isHost && desktopToken && req.get("X-Desktop-Token") !== desktopToken) {
      return res.sendStatus(403);
    }
    if (!isHost) {
      const addresses = peer ? getLocalAddresses(peer) : [];
      if (!addresses.length) return res.sendStatus(403);
      res.locals.localAddresses = addresses;
    }
    next();
  });

  initializeDatabase();

  app.post(["/api/setup", "/api/db/initialize", "/api/license/activate", "/api/auth/register"], (_req, res, next) => {
    if (res.locals.localAddresses) {
      return res.status(403).json({ error: "Complete this action on the computer hosting Repair Center." });
    }
    next();
  });

  let configured = Boolean(getVenue());
  app.use("/api/setup", createSetupRouter((venue) => {
    configured = true;
    onVenueConfigured?.(venue);
  }));
  const requireVenue = (_req, res, next) => {
    if (!configured) return res.status(409).json({ error: "Complete repair center setup first." });
    next();
  };

  app.use(express.json());

  // Routes exempt from DB initialization lock
  app.use("/api/db", requireVenue, dbRouter);
  app.use("/api/license", licenseRouter);
  app.use("/api", licenseGuardMiddleware, requireVenue);
  app.use("/api/auth", authRouter);
  app.use("/api", requireUserSession);

  app.get("/api/local-network", (_req, res) => {
    res.set("Cache-Control", "no-store").json(res.locals.localAddresses ?? getLocalAddresses());
  });

  // API Routes
  app.use("/api", sessionsRouter);
  app.use("/api", stationsRouter);
  app.use("/api/menu", menuRouter);
  app.use("/api/orders", ordersRouter);
  app.use("/api/maintenance", maintenanceRouter);
  app.use("/api/resets", resetsRouter);
  app.use("/api/users", usersRouter);
  app.use("/api/admin", adminRouter);

  if (staticDir) {
    app.use("/api", (_req, res) => res.sendStatus(404));
    app.use(express.static(staticDir));
    app.get("/{*path}", (_req, res) => res.sendFile(path.join(staticDir, "index.html")));
  }

  const server = app.listen(port, host);
  await once(server, "listening");
  return server;
}
