"use strict";
// One address for the whole app: /api and /socket.io go to the gateway, the
// rest to the Next.js frontend. Same job as nginx in docker-compose, with no
// extra installs. Websockets are passed through.
const http = require("http");
const net = require("net");

const PORT = Number(process.env.PROXY_PORT) || 8080;
const FRONTEND = new URL(process.env.FRONTEND || "http://127.0.0.1:3000");
const BACKEND = new URL(process.env.BACKEND || "http://127.0.0.1:10000");

const targetFor = (url = "") =>
  url.startsWith("/api/") || url === "/api" || url.startsWith("/socket.io") ? BACKEND : FRONTEND;

const server = http.createServer((req, res) => {
  const target = targetFor(req.url);
  const upstream = http.request(
    {
      host: target.hostname,
      port: target.port,
      method: req.method,
      path: req.url,
      headers: { ...req.headers, "x-forwarded-proto": "https", "x-forwarded-host": req.headers.host },
    },
    (up) => {
      res.writeHead(up.statusCode || 502, up.headers);
      up.pipe(res);
    }
  );
  upstream.on("error", () => {
    if (!res.headersSent) res.writeHead(502, { "content-type": "text/plain" });
    res.end("GameZone is still starting. Try again in a moment.");
  });
  req.pipe(upstream);
});

server.on("upgrade", (req, socket, head) => {
  const target = targetFor(req.url);
  const upstream = net.connect(Number(target.port), target.hostname, () => {
    let raw = `${req.method} ${req.url} HTTP/${req.httpVersion}\r\n`;
    for (let i = 0; i < req.rawHeaders.length; i += 2) raw += `${req.rawHeaders[i]}: ${req.rawHeaders[i + 1]}\r\n`;
    upstream.write(raw + "\r\n");
    if (head && head.length) upstream.write(head);
    upstream.pipe(socket);
    socket.pipe(upstream);
  });
  const close = () => { socket.destroy(); upstream.destroy(); };
  upstream.on("error", close);
  socket.on("error", close);
});

server.listen(PORT, "0.0.0.0", () => console.log(`[proxy] GameZone on :${PORT}`));
