# Deploying GameZone for free

GameZone runs in two places, both on free plans with no credit card:

| Part | Where | What runs there |
|---|---|---|
| Frontend (Next.js) | Vercel, project `ft-trancendance` | the pages, plus a forward of `/api/*` to the backend |
| Backend | Render, one free web service `gamezone-backend-ylj9` | all seven services and the gateway, in one container |

```
browser ── pages, /api/* ──▶ Vercel ── /api/* ──▶ Render: gateway :$PORT
   │                                                 ├─ auth :5001   ├─ chat :5003
   └──── sockets (wss, with a ticket) ─────────────▶ ├─ dashboard :5002 ├─ user :5004
                                                     ├─ ping-pong :5500 ├─ parcheesi :5555
                                                     └─ db (SQLite) :5000
```

Why it's built this way:

- **API calls go through Vercel** (`vercel.json`), so the login cookies belong to the
  Vercel address. Browsers block cookies from a second domain more and more; this avoids it.
- **Sockets can't go through Vercel**, so they connect straight to Render. The browser first
  asks `/api/socket-ticket` (through Vercel, with its cookies) for a ticket that lasts one
  hour, and sends it when it opens the socket. See `frontend/src/utils/backend.ts`.
- **One container** because Render's free plan gives 750 hours a month per account, which is
  one always-on service. All services together use about 180 MB of the 512 MB.
- Prometheus, Grafana and the ELK stack are left out: they need several GB of memory.
  They still run with `docker compose` as before.

## First deploy

1. Sign up at Render with **GitHub** (render.com → Get Started → GitHub). No card needed.
2. Open this link and press **Deploy Blueprint**:
   <https://render.com/deploy?repo=https://github.com/YOUSSEFLJ9/game_zone/tree/free-deploy>
   Render reads `render.yaml`, makes a random `JWT_SECRETS`, builds the container
   (about 5 to 10 minutes) and starts it.
3. When the service shows **Live**, check that its address is
   `https://gamezone-backend-ylj9.onrender.com`. If Render added letters to the name,
   put the real address in `vercel.json` (the `/api` route) and in the Vercel variable
   `NEXT_PUBLIC_BACKEND_URL`, then redeploy the frontend.
4. Open the frontend: `https://ft-trancendance-git-free-deploy-yousseflj9s-projects.vercel.app`.

Vercel needs one variable, already set for this project:

| Variable | Value |
|---|---|
| `NEXT_PUBLIC_BACKEND_URL` | `https://gamezone-backend-ylj9.onrender.com` |

When it is set, the browser-only demo mode is off. Without it, `*.vercel.app` runs the demo.

## What the free plan means

- **Sleeping.** Render stops a free service after 15 minutes without visitors, and starting
  again takes about a minute. The backend pings itself every 10 minutes so it stays awake
  (`deploy/all-in-one/keepAlive.js`); that uses about 744 of the 750 free hours a month.
  Set `KEEP_ALIVE=off` in Render to let it sleep.
- **The disk is wiped** on every restart and every deploy (a push to `free-deploy` deploys).
  Accounts, chats, games and uploaded pictures are lost then, unless you turn on the
  database copy below. Uploaded pictures are not copied either way.
- **Mail ports are blocked** (25, 465, 587), so Gmail can't send the sign-up code from Render.
  New accounts are verified right away (`EMAIL_VERIFICATION=off`).
- **Large uploads** go through Vercel's forward. Its size limit isn't documented and hasn't
  been measured here; very large files may be refused.

## Optional settings (Render → the service → Environment)

**Keep the database across restarts.** In Vercel, create a Blob store (Storage → Create →
Blob, private), copy its `BLOB_READ_WRITE_TOKEN`, and add it in Render. The backend then
loads the last copy when it starts, and saves a new one every 20 minutes when something
changed and when Render stops it (`deploy/all-in-one/dbSnapshot.js`). The free Hobby plan
includes 2,000 uploads a month; `DB_SNAPSHOT_MINUTES` changes the interval (20 or more).

**Email codes.** Create a free account at a mail provider that accepts port 2525, for example
Brevo, and add `EMAIL_VERIFICATION=on`, `SMTP_HOST=smtp-relay.brevo.com`, `SMTP_PORT=2525`,
`MAIL_USER_SERVICE`, `MAIL_USER_PASSWORD` (the provider's SMTP login) and `MAIL_FROM`
(a sender address the provider has verified).

**Google sign-in.** Create an OAuth client in Google Cloud Console (APIs & Services →
Credentials → OAuth client ID → Web application) with the redirect URI
`https://<frontend address>/api/auth/login/google/callback`, then add `GOOGLE_CLIENT_ID`,
`GOOGLE_CLIENT_SECRET` and `GOOGLE_CALLBACK` (that same URI). Without them the Google
button answers "Google sign-in isn't set up on this server yet."

## All settings

Every host, address and origin that used to be written in the code is now a setting with a
default that keeps `docker compose` working. The full list with explanations is in
[`.env.example`](.env.example) (backend) and [`frontend/.env.example`](frontend/.env.example).

## Trying the whole app in a GitHub Codespace

A Codespace runs the frontend and every backend service on one GitHub machine,
behind one address on port 8080. It needs no hosting account or card.

1. On GitHub, open the repository, press **Code**, then the **Codespaces** tab,
   then **...** and **New with options**.
2. Pick the `free-deploy` branch (or `main` once this is merged) and the
   **4-core** machine, then press **Create codespace**.
3. The first start builds everything, which takes several minutes. Then open
   the **Ports** tab and the address next to **GameZone (8080)**. GitHub shows
   a one-time warning page for development ports; press **Continue**.

How it works: `.devcontainer/devcontainer.json` runs `deploy/codespace/setup.sh`
once (builds the backend and `next build`), then `deploy/codespace/start.sh` on
every start. That script starts the backend on 10000, the frontend on 3000 and
`deploy/codespace/proxy.js` on 8080, which sends `/api` and `/socket.io` to the
gateway and the rest to the frontend, like nginx does in docker-compose. It also
makes port 8080 public, so the link opens without a GitHub sign-in. Logs are in
`/tmp/gamezone/`. To restart everything, run `bash deploy/codespace/start.sh`.

Free use: personal accounts get 120 core-hours a month, so a 4-core machine
runs for about 30 hours (a 2-core one for about 60). A codespace stops after
30 minutes without activity in its editor, and the link stops with it; start
it again from the Codespaces list. The database lives on the codespace's disk,
so it stays until the codespace is deleted.

## Running the all-in-one backend yourself

```bash
docker build -f deploy/all-in-one/Dockerfile -t gamezone-backend .
docker run -p 10000:10000 -e JWT_SECRETS=change-me -e EMAIL_VERIFICATION=off gamezone-backend
curl localhost:10000/health   # {"ok":true}
```

## The docker-compose setup

Unchanged: `make` (or `docker compose up --build`) with a `.env` made from `.env.example`.
nginx now answers on any host name instead of `e3r4p12.1337.ma`.
