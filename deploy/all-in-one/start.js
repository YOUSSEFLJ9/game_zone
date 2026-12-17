// Runs every GameZone backend service inside one Node.js process.
//
// Free hosts give one small machine (Render free: 512 MB), so the eight
// separate containers of docker-compose don't fit. Here each service still
// listens on its usual port, but only the gateway is public (on $PORT).

"use strict";

const path = require("path");
const fs = require("fs");

const BACKEND = path.resolve(__dirname, "../../backend");

// In docker-compose the services find each other by name (http://db-service:5000).
// Here they all run on this machine, so point them at 127.0.0.1.
process.env.SERVICES_HOST = process.env.SERVICES_HOST || "127.0.0.1"; // used by the gateway
process.env.DB_SERVICE_URL = process.env.DB_SERVICE_URL || "http://127.0.0.1:5000"; // used by the others

// One bad request in one service must not take every service down.
process.on("unhandledRejection", (err) => console.error("[all-in-one] unhandled rejection:", err));
process.on("uncaughtException", (err) => console.error("[all-in-one] uncaught exception:", err));

// --- start the services ----------------------------------------------------
// The database first, so the others find it when they start.
const ENTRIES = [
  "db-service/dist/server.js",
  "auth-service/OUTDIR/server.js",
  "User-Service/dist/server.js",
  "dashboard-service/OUTDIR/server.js",
  "chat-service/dist/server.js",
  "ping-pong-service/dist/server.js",
  "parcheesi-service/dist/server.js",
  "gateway-service/dist/server.js",
];

async function main() {
  const snapshot = require("./dbSnapshot");
  await snapshot.restore();

  for (const entry of ENTRIES) {
    const file = path.join(BACKEND, entry);
    if (!fs.existsSync(file)) {
      console.error(`[all-in-one] missing build output: ${file}`);
      process.exit(1);
    }
    console.log(`[all-in-one] starting ${entry}`);
    require(file);
  }

  snapshot.startSchedule();
  require("./keepAlive").start();
}

main().catch((err) => {
  console.error("[all-in-one] failed to start:", err);
  process.exit(1);
});
