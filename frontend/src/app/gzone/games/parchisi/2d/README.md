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
