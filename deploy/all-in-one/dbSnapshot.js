// Keeps a copy of the SQLite database in Vercel Blob, so accounts and game
// history survive a restart or redeploy on a host whose disk is wiped (Render free).
//
// It only runs when BLOB_READ_WRITE_TOKEN is set. Without it the database
// lives on the local disk only, exactly as before.
//
// - On start: downloads the last copy, if there is one, before db-service opens it.
// - While running: uploads a new copy every DB_SNAPSHOT_MINUTES (default 20)
//   when something changed, and once more when the host stops the service.
//   Vercel's free Hobby plan includes 2,000 uploads a month, so keep the
//   interval at 20 minutes or more.

"use strict";

const fs = require("fs");
const path = require("path");

const TOKEN = process.env.BLOB_READ_WRITE_TOKEN;
const PATHNAME = process.env.DB_SNAPSHOT_PATH || "gamezone/dataBase.db";
const MINUTES = Math.max(5, Number(process.env.DB_SNAPSHOT_MINUTES) || 20);
const DB_FILE = path.resolve(__dirname, "../../backend/db-service/data/dataBase.db");
const CONNECTION = path.resolve(__dirname, "../../backend/db-service/dist/db/connectionDb.js");

let lastSavedVersion = null;
let saving = null;

function blob() {
  return require("@vercel/blob");
}

async function restore() {
  if (!TOKEN) {
    console.log("[snapshot] BLOB_READ_WRITE_TOKEN not set: the database is kept on local disk only.");
    return;
  }
  try {
    const result = await blob().get(PATHNAME, { access: "private", token: TOKEN, useCache: false });
    if (!result || result.statusCode !== 200 || !result.stream) {
      console.log("[snapshot] no saved database yet; starting with an empty one.");
      return;
    }
    const bytes = Buffer.from(await new Response(result.stream).arrayBuffer());
    fs.mkdirSync(path.dirname(DB_FILE), { recursive: true });
    fs.writeFileSync(DB_FILE, bytes);
    console.log(`[snapshot] restored the database (${bytes.length} bytes).`);
  } catch (err) {
    console.error("[snapshot] could not restore the database; starting with an empty one:", err.message);
  }
}

function currentVersion(db) {
  // total_changes counts every row written by this connection since it opened.
  return db.prepare("SELECT total_changes() AS n").get().n;
}

async function save(reason) {
  if (!TOKEN) return;
  if (saving) return saving;
  saving = (async () => {
    try {
      const db = require(CONNECTION).default;
      const version = currentVersion(db);
      if (version === lastSavedVersion) return;
      const tmp = `${DB_FILE}.snapshot`;
      await db.backup(tmp);
      const bytes = fs.readFileSync(tmp);
      fs.unlinkSync(tmp);
      await blob().put(PATHNAME, bytes, {
        access: "private",
        token: TOKEN,
        addRandomSuffix: false,
        allowOverwrite: true,
        contentType: "application/vnd.sqlite3",
      });
      lastSavedVersion = version;
      console.log(`[snapshot] saved the database (${reason}, ${bytes.length} bytes).`);
    } catch (err) {
      console.error(`[snapshot] could not save the database (${reason}):`, err.message);
    } finally {
      saving = null;
    }
  })();
  return saving;
}

function startSchedule() {
  if (!TOKEN) return;
  try {
    // Nothing to upload until something changes after the restore.
    lastSavedVersion = currentVersion(require(CONNECTION).default);
  } catch {
    /* db not open yet; the first tick will save */
  }
  setInterval(() => save("timer"), MINUTES * 60 * 1000).unref();

  let stopping = false;
  const stop = async (signal) => {
    if (stopping) return;
    stopping = true;
    console.log(`[snapshot] ${signal}: saving before exit.`);
    const timeout = new Promise((resolve) => setTimeout(resolve, 20000));
    await Promise.race([save(signal), timeout]);
    process.exit(0);
  };
  process.on("SIGTERM", () => stop("SIGTERM"));
  process.on("SIGINT", () => stop("SIGINT"));
}

module.exports = { restore, save, startSchedule };
