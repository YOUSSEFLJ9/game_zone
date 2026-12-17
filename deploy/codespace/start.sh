#!/usr/bin/env bash
# Starts the backend, the frontend and the one-port proxy in a Codespace.
# Logs: /tmp/gamezone/*.log. Safe to run again: it restarts everything.
set -uo pipefail
cd "$(dirname "$0")/../.."
ROOT="$PWD"
LOGS=/tmp/gamezone
mkdir -p "$LOGS"

pkill -f "deploy/all-in-one/start.js" 2>/dev/null || true
pkill -f "next start" 2>/dev/null || true
pkill -f "deploy/codespace/proxy.js" 2>/dev/null || true
sleep 1

# A login-signing secret made on this machine and kept in the codespace only.
SECRET_FILE="$HOME/.gamezone-jwt-secret"
if [ ! -s "$SECRET_FILE" ]; then
  (umask 077; node -e "process.stdout.write(require('crypto').randomBytes(48).toString('base64url'))" > "$SECRET_FILE")
fi

if [ -n "${CODESPACE_NAME:-}" ]; then
  PUBLIC_URL="https://${CODESPACE_NAME}-8080.${GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN:-app.github.dev}"
else
  PUBLIC_URL="http://localhost:8080"
fi

JWT_SECRETS="$(cat "$SECRET_FILE")" \
PORT=10000 \
HOST="$PUBLIC_URL" \
ALLOWED_ORIGINS="$PUBLIC_URL" \
EMAIL_VERIFICATION="${EMAIL_VERIFICATION:-off}" \
KEEP_ALIVE=off \
  nohup node deploy/all-in-one/start.js > "$LOGS/backend.log" 2>&1 &

(cd frontend && PORT=3000 nohup npx next start -p 3000 > "$LOGS/frontend.log" 2>&1 &)

PROXY_PORT=8080 FRONTEND=http://127.0.0.1:3000 BACKEND=http://127.0.0.1:10000 \
  nohup node deploy/codespace/proxy.js > "$LOGS/proxy.log" 2>&1 &

# Let the address open without a GitHub sign-in (anyone with the link).
if [ -n "${CODESPACE_NAME:-}" ] && command -v gh >/dev/null; then
  gh codespace ports visibility 8080:public -c "$CODESPACE_NAME" >> "$LOGS/proxy.log" 2>&1 \
    || echo "Could not make port 8080 public; it still opens for you when signed in to GitHub." >> "$LOGS/proxy.log"
fi

echo "GameZone is starting at $PUBLIC_URL (logs in $LOGS)"
