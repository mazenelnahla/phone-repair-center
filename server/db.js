import Database from "better-sqlite3";
import path from "path";
import fs from "fs";
import { dataDir } from "./utils/dataDirectory.js";
import bcrypt from "bcryptjs";
import { v4 as uuidv4 } from "uuid";

if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

export const dbPath = path.join(dataDir, "data.db");
let db = null;
let isDbInitialized = fs.existsSync(dbPath);

console.log(`Database location: ${dbPath} (Exists: ${isDbInitialized})`);

export function getDb() {
  if (!db) {
    db = new Database(dbPath);
  }
  return db;
}

export function checkIsDbInitialized() {
  return isDbInitialized && fs.existsSync(dbPath);
}

export async function initializeDatabase({ seedDefaultAdmin = true } = {}) {
  const database = getDb();

  database.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      password TEXT NOT NULL,
      isAdmin INTEGER DEFAULT 0,
      createdAt TEXT NOT NULL,
      updatedAt TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS authSessions (
      tokenHash TEXT PRIMARY KEY,
      userId TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      expiresAt INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS venueSettings (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      nameEn TEXT NOT NULL,
      nameAr TEXT NOT NULL,
      icon BLOB
    );

    CREATE TABLE IF NOT EXISTS sessions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      startTime TEXT NOT NULL,
      customerName TEXT NOT NULL,
      customerPhone TEXT NOT NULL,
      stationType TEXT NOT NULL,
      stationName TEXT NOT NULL,
      gameType TEXT NOT NULL,
      sessionNotes TEXT NOT NULL,
      hourlyRate TEXT NOT NULL,
      endTime TEXT,
      archivedAt TEXT,
      paidPiastres INTEGER CHECK (paidPiastres >= 0),
      staffMember TEXT,
      notes TEXT
    );

    CREATE TABLE IF NOT EXISTS phoneBrands (
      name TEXT NOT NULL PRIMARY KEY COLLATE NOCASE,
      active INTEGER NOT NULL DEFAULT 1
    );

    INSERT OR IGNORE INTO phoneBrands (name)
    VALUES ('Apple'), ('Samsung'), ('Google'), ('Xiaomi'), ('Oppo'), ('Huawei'), ('Other');

    CREATE TABLE IF NOT EXISTS stations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      stationType TEXT DEFAULT 'Apple',
      UNIQUE (stationType, name)
    );

    CREATE TABLE IF NOT EXISTS menuItems (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      category TEXT NOT NULL,
      price REAL NOT NULL,
      stock INTEGER NOT NULL DEFAULT 0 CHECK (stock >= 0)
    );

    CREATE TABLE IF NOT EXISTS sessionOrders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      sessionId INTEGER NOT NULL,
      recordId INTEGER DEFAULT 0,
      itemName TEXT NOT NULL,
      menuItemId INTEGER,
      quantity INTEGER NOT NULL,
      price REAL NOT NULL,
      createdAt TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS dailyResets (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      resetAt TEXT NOT NULL,
      totalProfit REAL NOT NULL,
      sessionCount INTEGER NOT NULL,
      resetBy TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS maintenanceLogs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      deviceName TEXT NOT NULL,
      cost REAL NOT NULL DEFAULT 0,
      description TEXT,
      status TEXT NOT NULL DEFAULT 'Under Maintenance',
      createdAt TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS app_license (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      licenseKey TEXT NOT NULL,
      planName TEXT NOT NULL,
      customerName TEXT,
      machineId TEXT,
      activatedAt TEXT NOT NULL,
      expiresAt TEXT,
      status TEXT NOT NULL DEFAULT 'active'
    );
  `);

  if (!database.prepare("PRAGMA table_info(phoneBrands)").all().some(({ name }) => name === "active")) {
    database.exec("ALTER TABLE phoneBrands ADD COLUMN active INTEGER NOT NULL DEFAULT 1");
  }

  database.transaction(() => {
    const columns = database.prepare("PRAGMA table_info(sessions)").all().map(({ name }) => name);
    if (!columns.includes("archivedAt")) {
      database.exec("ALTER TABLE sessions ADD COLUMN archivedAt TEXT");
    }
    if (!columns.includes("paidPiastres")) {
      database.exec("ALTER TABLE sessions ADD COLUMN paidPiastres INTEGER CHECK (paidPiastres >= 0)");
    }
  }).immediate();

  // Older catalogs made model names unique across all vendors.
  database.transaction(() => {
    const legacyIndex = database.prepare(`
      SELECT 1 FROM pragma_index_list('stations') AS indexes
      JOIN pragma_index_info(indexes.name) AS columns
      WHERE indexes."unique" = 1
      GROUP BY indexes.name
      HAVING COUNT(*) = 1 AND MIN(columns.name) = 'name'
    `).get();
    if (!legacyIndex) return;

    database.exec(`
      CREATE TABLE stations_by_vendor (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        stationType TEXT DEFAULT 'Apple',
        UNIQUE (stationType, name)
      );
      INSERT INTO stations_by_vendor (id, name, stationType)
      SELECT id, name, stationType FROM stations;
      DROP TABLE stations;
      ALTER TABLE stations_by_vendor RENAME TO stations;
    `);
  }).immediate();

  try {
    const tables = database.prepare("SELECT name FROM sqlite_master WHERE type='table'").all().map((t) => t.name);

    if (tables.includes("vendorNames")) {
      const stationsCount = database.prepare("SELECT COUNT(*) as count FROM stations").get().count;
      if (stationsCount === 0) {
        database.exec(`
          INSERT INTO stations (id, name, stationType)
          SELECT id, name, COALESCE(stationType, 'Apple') FROM vendorNames;
        `);
      }
    }

    if (tables.includes("records")) {
      const sessionsCount = database.prepare("SELECT COUNT(*) as count FROM sessions").get().count;
      if (sessionsCount === 0) {
        database.exec(`
          INSERT INTO sessions (id, startTime, customerName, customerPhone, stationType, stationName, gameType, sessionNotes, hourlyRate, endTime, staffMember, notes)
          SELECT id, Date_in, CustomerName, CustomerPhoneNumber, Device_Type, VendorName, ModelName, issue, MaintinancePrice, Date_out, DoneBy, Notes FROM records;
        `);
      }
    }

    const menuCols = database.prepare("PRAGMA table_info(menuItems)").all().map((c) => c.name);
    if (!menuCols.includes("stock")) {
      database.exec("ALTER TABLE menuItems ADD COLUMN stock INTEGER NOT NULL DEFAULT 0 CHECK (stock >= 0);");
    }

    if (tables.includes("sessionOrders")) {
      const orderCols = database.prepare("PRAGMA table_info(sessionOrders)").all().map((c) => c.name);
      if (!orderCols.includes("menuItemId")) {
        database.exec("ALTER TABLE sessionOrders ADD COLUMN menuItemId INTEGER;");
      }
      if (!orderCols.includes("sessionId")) {
        database.exec("ALTER TABLE sessionOrders ADD COLUMN sessionId INTEGER DEFAULT 0;");
      }
      if (!orderCols.includes("recordId")) {
        database.exec("ALTER TABLE sessionOrders ADD COLUMN recordId INTEGER DEFAULT 0;");
      }
      database.exec(`
        UPDATE sessionOrders SET sessionId = recordId WHERE (sessionId IS NULL OR sessionId = 0) AND recordId > 0;
        UPDATE sessionOrders SET recordId = sessionId WHERE (recordId IS NULL OR recordId = 0) AND sessionId > 0;
      `);
    }
  } catch (e) {
    console.warn("Migration warning:", e);
  }

  try {
    const count = database.prepare("SELECT COUNT(*) as count FROM users").get();
    if (seedDefaultAdmin && count.count === 0) {
      const defaultPassword = await bcrypt.hash("123456", 10);
      const adminId = uuidv4();
      const now = new Date().toISOString();
      database.prepare(
        "INSERT INTO users (id, email, name, password, isAdmin, createdAt, updatedAt) VALUES (?, ?, ?, ?, ?, ?, ?)"
      ).run(adminId, "admin@admin.com", "Admin Staff", defaultPassword, 1, now, now);
      console.log("🔑 Default admin user seeded: admin@admin.com / 123456");
    }

    const vCount = database.prepare("SELECT COUNT(*) as count FROM stations").get();
    if (vCount.count === 0) {
      const insertStation = database.prepare("INSERT INTO stations (name, stationType) VALUES (?, ?)");
      insertStation.run("iPhone 15", "Apple");
      insertStation.run("Galaxy S24", "Samsung");
      insertStation.run("Pixel 8", "Google");
      insertStation.run("Redmi Note 13", "Xiaomi");
      console.log("Default phone models seeded");
    }
  } catch (err) {
    console.error("Failed to seed default admin or device categories:", err);
  }

  isDbInitialized = true;
}
