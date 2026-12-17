// Render's free web services go to sleep after 15 minutes without visitors,
// and their disk is wiped when they do. Waking up again takes about a minute.
//
// On Render (which sets RENDER_EXTERNAL_URL), or when KEEP_ALIVE_URL is set, this
// calls /health on the service's own public address every 10 minutes so it stays awake.
// One always-on service uses about 744 of the 750 free hours Render gives each month.
// Set KEEP_ALIVE=off to let the service sleep instead.

"use strict";

function start() {
  if (process.env.KEEP_ALIVE === "off") return;
  const base = process.env.KEEP_ALIVE_URL || process.env.RENDER_EXTERNAL_URL;
  if (!base) return;
  const url = `${base.replace(/\/$/, "")}/health`;
  const minutes = Math.max(5, Number(process.env.KEEP_ALIVE_MINUTES) || 10);
  setInterval(() => {
    fetch(url).catch((err) => console.error("[keep-alive] ping failed:", err.message));
  }, minutes * 60 * 1000).unref();
  console.log(`[keep-alive] pinging ${url} every ${minutes} minutes.`);
}

module.exports = { start };
