#!/usr/bin/env bash
# Builds every backend service and the frontend inside a GitHub Codespace.
# Run from the repository root (the devcontainer does this for you).
set -euo pipefail
cd "$(dirname "$0")/../.."
ROOT="$PWD"

for s in db-service auth-service User-Service dashboard-service chat-service ping-pong-service parcheesi-service gateway-service; do
  echo "=== building $s"
  (cd "backend/$s" && npm install --legacy-peer-deps --no-audit --no-fund && npm run build)
done
mkdir -p backend/db-service/dist/db
cp backend/db-service/src/db/schema.sql backend/db-service/dist/db/schema.sql
(cd deploy/all-in-one && npm install --omit=dev --no-audit --no-fund)

echo "=== building frontend"
cd "$ROOT/frontend"
npm install --legacy-peer-deps --no-audit --no-fund
# No NEXT_PUBLIC_BACKEND_URL: the frontend talks to the same address it is
# served from, and the proxy on port 8080 sends /api and /socket.io on.
npx next build
echo "=== setup done"
