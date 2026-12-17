// Browser origins allowed to call the gateway directly (CORS and sockets).
// ALLOWED_ORIGINS is a comma-separated list; a * matches any run of letters,
// digits, dots and dashes, e.g. https://ft-trancendance-*.vercel.app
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
