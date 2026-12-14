import "dotenv/config";
import { dbPath } from "./db.js";
import { startServer } from "./app.js";

const server = await startServer({
  port: Number(process.env.PORT || 3005),
  host: "127.0.0.1",
  behindLocalProxy: true,
});
console.log(`✅ Server running on http://localhost:${server.address().port}`);
console.log(`📁 Database: ${dbPath}`);
