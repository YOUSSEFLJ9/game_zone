// Where this service finds the other GameZone services.
// docker-compose: each service is reachable by its own name (the defaults below).
// One machine (deploy/all-in-one): set these to http://127.0.0.1:<port>.
export const DB_SERVICE_URL = (process.env.DB_SERVICE_URL || "http://db-service:5000").replace(/\/$/, "");

// Browser origins allowed to call this service (CORS, socket.io long polling).
// ALLOWED_ORIGINS is a comma-separated list, for example
// https://gamezone.example.com,https://my-app-*.vercel.app (* = any letters, digits, dots, dashes).
const DEFAULT_ORIGINS = ["http://localhost:3000", "https://localhost:3000"];

function toMatcher(origin: string): string | RegExp {
  if (!origin.includes("*")) return origin;
  const escaped = origin.replace(/[.+?^${}()|[\]\\]/g, "\\$&").replace(/\*/g, "[a-z0-9.-]*");
  return new RegExp(`^${escaped}$`, "i");
}

export const ALLOWED_ORIGINS: (string | RegExp)[] = (process.env.ALLOWED_ORIGINS || "")
  .split(",")
  .map((o) => o.trim().replace(/\/$/, ""))
  .filter(Boolean)
  .map(toMatcher)
  .concat(DEFAULT_ORIGINS);
