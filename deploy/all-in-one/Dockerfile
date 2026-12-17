# One container with every GameZone backend service, for small free hosts.
# Build from the repository root:
#   docker build -f deploy/all-in-one/Dockerfile -t gamezone-backend .
# See DEPLOY.md.

FROM node:22-bookworm-slim AS build

# Tools for native modules (better-sqlite3, sqlite3) in case no prebuilt binary fits.
# Not fatal: the prebuilt binaries cover linux x64 and arm64.
RUN (apt-get update \
 && apt-get install -y --no-install-recommends python3 make g++ ca-certificates \
 && rm -rf /var/lib/apt/lists/*) || echo "build tools not installed; using prebuilt binaries"

WORKDIR /app
COPY backend/ backend/
COPY deploy/all-in-one/ deploy/all-in-one/

RUN set -e; \
    for s in db-service auth-service User-Service dashboard-service chat-service ping-pong-service parcheesi-service gateway-service; do \
      echo "=== $s"; \
      cd /app/backend/$s; \
      npm install --legacy-peer-deps --no-audit --no-fund; \
      npm run build; \
    done; \
    cp /app/backend/db-service/src/db/schema.sql /app/backend/db-service/dist/db/schema.sql; \
    cd /app/deploy/all-in-one && npm install --omit=dev --no-audit --no-fund

FROM node:22-bookworm-slim
ENV NODE_ENV=production
WORKDIR /app
COPY --from=build /app /app

# Render (and most hosts) set PORT; the gateway listens on it.
ENV PORT=10000
EXPOSE 10000

# 512 MB machines: keep the heap well under the limit.
CMD ["node", "--max-old-space-size=320", "deploy/all-in-one/start.js"]
