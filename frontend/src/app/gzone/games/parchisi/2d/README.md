# Parcheesi 2D

A mobile-first 2D board for the Parcheesi game, at `/gzone/games/parchisi/2d`
(the "2D Classic" card on the Parcheesi menu).

It uses the existing `parcheesi-service` local namespace
(`/games/parchisi/local`) and the same socket events as the 3D local game,
so every rule, dice roll and move is decided by the server:

| Client sends | Server sends back |
| --- | --- |
| `createGame { playersnumber }` | `gameStarted { gameId }` |
| `readyToPlayX { gameId }` | `addPlayer`, then `setPlayerTurn { color }` after 5 s |
| `requestRollDices { gameId, color }` | `rollDices`, `move`/`jump` (auto moves), `moveAble` or `setPlayerTurn` |
| `moveRequest { gameId, sphere_id, sphere_type, choice }` | `move`/`jump`, `moveAble` or `setPlayerTurn`, `gameOver` |

Seats can be a person (pass the phone) or the computer. Computer seats are
played by this client with the same events a person sends.

## Files

- `lib/boardGeometry.ts` maps the server's 68 shared squares, 7 home steps,
  bases and goals onto a 19 x 19 grid (RED bottom, GREEN right, YELLOW top, BLUE left).
- `lib/useParchisi2D.ts` holds the socket, an event queue that paces the
  animations, and the computer players.
- `components/` has the board (SVG plus animated pieces), dice, player panels
  and the win screen.

## Running it locally

In production the page reaches the service through nginx and the gateway
(`/socket.io/parchisi`), like the 3D game. For local development without the
gateway, run the service and point the page at it:

```bash
cd backend/parcheesi-service && npx ts-node src/server.ts        # port 5555
cd frontend && NEXT_PUBLIC_PARCHISI_SOCKET_URL=http://localhost:5555 npm run dev
```

The `/gzone` pages still need a signed-in session from the auth service.

## Screen sizes

The board is the largest square that fits the screen. On tall screens
(phones, upright tablets) the player panels sit above and below it; on wide
screens (desktop, sideways tablets and phones) they sit beside it. See
`.game` and `.arena` in `components/parchisi2d.module.css`.

## Playing without the game server

`lib/engine/` is a copy of the local-game code from
`backend/parcheesi-service/src` (board, rules and local room), with only
imports and logging changed. `lib/engine/offlineSocket.ts` answers the same
socket events as the service's `/games/parchisi/local` namespace. If the
service can't be reached within 4 seconds, or the connection fails, the page
switches to it and the game runs entirely in the browser. Set
`NEXT_PUBLIC_PARCHISI_ENGINE=browser` to skip the server. This is what makes
the page playable on a static preview such as Vercel. Guests can open this
page without signing in (see `GUEST_PATHS` in `src/context/AuthUserContext.tsx`).
Keep `lib/engine/` in sync when the service's rules change.

## Vercel

Vercel only hosts the frontend. `vercel.json` at the repository root builds
`frontend/` with the Next.js builder (so it works even though the Vercel
project builds from the repository root), sends `/` to this page, and
`frontend/.npmrc` lets npm install the frontend's dependencies there. On any
`*.vercel.app` address the page uses the in-browser engine straight away.
Sign-in, chat and the other games need the backend services, so they don't
work on Vercel.
