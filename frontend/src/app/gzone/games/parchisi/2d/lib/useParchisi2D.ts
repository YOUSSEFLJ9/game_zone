"use client";

// Socket + game-state hook for the 2D Parcheesi board.
// It drives a local (same device) game on parcheesi-service's
// "/games/parchisi/local" namespace, so all rules stay on the server.
// Seats marked as bots are played by this client: it rolls and picks
// a move for them with the same socket events a person would send.

import { useCallback, useEffect, useRef, useState } from "react";
import { io, type Socket } from "socket.io-client";
import { isDemoMode } from "@/utils/demoMode";
import { connectSocket } from "@/utils/backend";
import { OfflineSocket } from "./engine/offlineSocket";
import { colorsForPlayers, progress, type PiecePos, type PlayerColor } from "./boardGeometry";

export type SeatKind = "human" | "bot";
export type Seat = { color: PlayerColor; name: string; kind: SeatKind };

export type Phase = "connecting" | "starting" | "playing" | "over" | "error";

export type GameEvent =
  | { type: "roll"; color: PlayerColor; dice: [number, number] }
  | { type: "capture"; color: PlayerColor }
  | { type: "goal"; color: PlayerColor };

export type ParchisiState = {
  phase: Phase;
  seats: Seat[];
  pieces: Record<string, PiecePos>; // key `${color}-${id}`
  turn: PlayerColor | null;
  awaitingRoll: boolean;
  dice: [number, number] | null;
  rolling: boolean;
  movables: Record<string, number[]>; // piece key -> step choices
  winner: Seat | null;
  flash: { text: string; color: PlayerColor; id: number } | null;
  message: string | null;
};

type ServerEvent =
  | { name: "gameStarted"; data: { gameId: string } }
  | { name: "setPlayerTurn"; data: { color: PlayerColor } }
  | { name: "rollDices"; data: { color: PlayerColor; dice1: number; dice2: number } }
  | { name: "move"; data: MoveData }
  | { name: "jump"; data: MoveData & { toStartPosition?: boolean } }
  | { name: "moveAble"; data: { sphere_id: number; sphere_type: PlayerColor; choice1: number; choice2: number } }
  | { name: "gameOver"; data: { winner: string; color: PlayerColor } };

type MoveData = {
  sphere_id: number;
  sphere_type: PlayerColor;
  place: number;
  se7en?: boolean;
  final?: boolean;
};

export const pieceKey = (color: PlayerColor, id: number) => `${color}-${id}`;

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** How long the board needs to show each server event before the next one. */
const EVENT_DURATION: Partial<Record<ServerEvent["name"], number>> = {
  rollDices: 750,
  move: 190,
  jump: 380,
};

function initialPieces(colors: PlayerColor[]): Record<string, PiecePos> {
  const pieces: Record<string, PiecePos> = {};
  for (const c of colors) for (let id = 1; id <= 4; id++) pieces[pieceKey(c, id)] = { kind: "base" };
  return pieces;
}

/** Map a server "move"/"jump" payload to a board position. */
function positionFrom(data: MoveData & { toStartPosition?: boolean }): PiecePos {
  if (data.toStartPosition) return { kind: "base" };
  if (data.final) return { kind: "goal" };
  if (data.se7en) return { kind: "home", index: Math.max(0, data.place - 1) };
  if (data.place > 0) return { kind: "track", index: data.place - 1 };
  return { kind: "base" };
}

type GameSocket = Socket | OfflineSocket;

/** How long to wait for the game server before playing in the browser. */
const SERVER_WAIT_MS = 4000;

function socketFor(): GameSocket {
  // NEXT_PUBLIC_PARCHISI_ENGINE=browser skips the server entirely.
  if (process.env.NEXT_PUBLIC_PARCHISI_ENGINE === "browser") return new OfflineSocket();
  // The demo (Vercel without NEXT_PUBLIC_BACKEND_URL) has no game server.
  if (isDemoMode()) return new OfflineSocket();
  // In production the app reaches the service through nginx and the gateway,
  // like the 3D game does. For local development set
  // NEXT_PUBLIC_PARCHISI_SOCKET_URL (for example http://localhost:5555).
  const direct = process.env.NEXT_PUBLIC_PARCHISI_SOCKET_URL;
  if (direct) return io(`${direct}/games/parchisi/local`, { transports: ["websocket"] });
  return connectSocket("/games/parchisi/local", {
    transports: ["websocket"],
    path: "/socket.io/parchisi",
    withCredentials: true,
  });
}

export function useParchisi2D(seats: Seat[] | null) {
  const [state, setState] = useState<ParchisiState>(() => ({
    phase: "connecting",
    seats: seats ?? [],
    pieces: {},
    turn: null,
    awaitingRoll: false,
    dice: null,
    rolling: false,
    movables: {},
    winner: null,
    flash: null,
    message: null,
  }));
  const [queueIdle, setQueueIdle] = useState(true);

  const socketRef = useRef<GameSocket | null>(null);
  const gameIdRef = useRef<string | null>(null);
  const queue = useRef<ServerEvent[]>([]);
  const running = useRef(false);
  const flashId = useRef(0);
  const stuckTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastMovables = useRef<Record<string, number[]>>({});
  const lastTried = useRef<{ key: string; choice: number } | null>(null);

  const clearStuckTimer = () => {
    if (stuckTimer.current) clearTimeout(stuckTimer.current);
    stuckTimer.current = null;
  };

  const showFlash = useCallback((text: string, color: PlayerColor) => {
    const id = ++flashId.current;
    setState((s) => ({ ...s, flash: { text, color, id } }));
    setTimeout(() => setState((s) => (s.flash?.id === id ? { ...s, flash: null } : s)), 1300);
  }, []);

  const apply = useCallback(
    (ev: ServerEvent) => {
      clearStuckTimer();
      switch (ev.name) {
        case "setPlayerTurn":
          setState((s) => ({
            ...s,
            phase: s.phase === "over" ? s.phase : "playing",
            turn: ev.data.color,
            awaitingRoll: true,
            movables: {},
          }));
          break;
        case "rollDices":
          setState((s) => ({
            ...s,
            dice: [ev.data.dice1, ev.data.dice2],
            rolling: true,
            awaitingRoll: false,
            movables: {},
          }));
          setTimeout(() => setState((s) => ({ ...s, rolling: false })), 650);
          break;
        case "move":
        case "jump": {
          const key = pieceKey(ev.data.sphere_type, ev.data.sphere_id);
          const pos = positionFrom(ev.data);
          setState((s) => ({ ...s, pieces: { ...s.pieces, [key]: pos } }));
          if (ev.name === "jump" && ev.data.toStartPosition) showFlash("Captured! +20", ev.data.sphere_type);
          if (pos.kind === "goal") showFlash("Home! +10", ev.data.sphere_type);
          break;
        }
        case "moveAble": {
          const key = pieceKey(ev.data.sphere_type, ev.data.sphere_id);
          const choices = [ev.data.choice1, ev.data.choice2].filter((c) => c > 0);
          setState((s) => ({ ...s, movables: { ...s.movables, [key]: choices } }));
          break;
        }
        case "gameOver":
          setState((s) => ({
            ...s,
            phase: "over",
            movables: {},
            awaitingRoll: false,
            winner: s.seats.find((p) => p.color === ev.data.color) ?? { color: ev.data.color, name: ev.data.winner, kind: "bot" },
          }));
          break;
        case "gameStarted":
          break;
      }
      return EVENT_DURATION[ev.name] ?? 0;
    },
    [showFlash]
  );

  const pump = useCallback(async () => {
    if (running.current) return;
    running.current = true;
    setQueueIdle(false);
    while (queue.current.length) {
      const ev = queue.current.shift()!;
      const wait = apply(ev);
      if (wait) await sleep(wait);
    }
    running.current = false;
    setQueueIdle(true);
  }, [apply]);

  const enqueue = useCallback(
    (ev: ServerEvent) => {
      queue.current.push(ev);
      void pump();
    },
    [pump]
  );

  // --- connection ---------------------------------------------------------
  useEffect(() => {
    if (!seats) return;
    const colors = seats.map((s) => s.color);
    const expected = colorsForPlayers(seats.length);
    if (colors.join() !== expected.join()) {
      setState((s) => ({ ...s, phase: "error", message: "Seat colours don't match the server's order." }));
      return;
    }

    // Start (or restart) a round from scratch: every piece in base and no
    // queued events, pending moves or dice left over from an earlier game.
    const resetRound = (message: string | null) => {
      queue.current = [];
      clearStuckTimer();
      lastMovables.current = {};
      lastTried.current = null;
      gameIdRef.current = null;
      setState({
        phase: "connecting",
        seats,
        pieces: initialPieces(colors),
        turn: null,
        awaitingRoll: false,
        dice: null,
        rolling: false,
        movables: {},
        winner: null,
        flash: null,
        message,
      });
    };
    resetRound(null);

    const forward = (name: ServerEvent["name"]) => (data: unknown) => enqueue({ name, data } as ServerEvent);
    let fallbackTimer: ReturnType<typeof setTimeout> | null = null;
    let started = false;

    const wire = (socket: GameSocket) => {
      socketRef.current = socket;
      socket.on("connect", () => {
        // A reconnect gets a brand-new game from the server, so the board
        // must start over too, or it would show the old game's pieces.
        if (started) {
          started = false;
          resetRound("Connection lost. Starting a new game.");
        }
        socket.emit("createGame", { playersnumber: seats.length });
      });
      socket.on("connect_error", () => {
        // No game server here (for example a static preview): run the same
        // rules in the browser instead of waiting forever.
        if (!started) playInBrowser();
      });
      socket.on("gameStarted", (data: { gameId: string }) => {
        started = true;
        if (fallbackTimer) clearTimeout(fallbackTimer);
        gameIdRef.current = data.gameId;
        setState((s) => ({ ...s, phase: "starting", message: null }));
        socket.emit("readyToPlayX", { gameId: data.gameId });
      });
      (["setPlayerTurn", "rollDices", "move", "jump", "moveAble", "gameOver"] as const).forEach((n) =>
        socket.on(n, forward(n))
      );
      socket.on("error", (data: { message?: string }) => {
        setState((s) => ({ ...s, message: data?.message ?? "Server error" }));
      });
      socket.on("lobbyClosed", () => setState((s) => ({ ...s, phase: "error", message: "The game was closed." })));
    };

    const playInBrowser = () => {
      if (fallbackTimer) clearTimeout(fallbackTimer);
      const old = socketRef.current;
      if (old instanceof OfflineSocket) return;
      old?.removeAllListeners();
      old?.disconnect();
      wire(new OfflineSocket());
    };

    const first = socketFor();
    wire(first);
    if (!(first instanceof OfflineSocket)) fallbackTimer = setTimeout(() => !started && playInBrowser(), SERVER_WAIT_MS);

    return () => {
      if (fallbackTimer) clearTimeout(fallbackTimer);
      clearStuckTimer();
      const socket = socketRef.current;
      socket?.removeAllListeners();
      socket?.disconnect();
      socketRef.current = null;
      gameIdRef.current = null;
    };
  }, [seats, enqueue]);

  // --- actions ------------------------------------------------------------
  const roll = useCallback(() => {
    const gameId = gameIdRef.current;
    if (!gameId || !state.turn || !state.awaitingRoll) return;
    setState((s) => ({ ...s, awaitingRoll: false }));
    socketRef.current?.emit("requestRollDices", { gameId, color: state.turn });
  }, [state.turn, state.awaitingRoll]);

  const move = useCallback(
    (color: PlayerColor, id: number, choice: number) => {
      const gameId = gameIdRef.current;
      if (!gameId) return;
      lastMovables.current = state.movables;
      lastTried.current = { key: pieceKey(color, id), choice };
      setState((s) => ({ ...s, movables: {} }));
      socketRef.current?.emit("moveRequest", { gameId, sphere_id: id, sphere_type: color, choice });
      // If the server rejects the move silently, give the other choices back
      // (without the one it refused, so a bot can't retry it forever).
      clearStuckTimer();
      stuckTimer.current = setTimeout(() => {
        const tried = lastTried.current;
        const restored: Record<string, number[]> = {};
        for (const [k, choices] of Object.entries(lastMovables.current)) {
          const left = tried && k === tried.key ? choices.filter((c) => c !== tried.choice) : choices;
          if (left.length) restored[k] = left;
        }
        setState((s) => (Object.keys(s.movables).length ? s : { ...s, movables: restored }));
      }, 3500);
    },
    [state.movables]
  );

  // --- bots ---------------------------------------------------------------
  const seatOf = (c: PlayerColor | null) => state.seats.find((s) => s.color === c);
  const botTurn = state.phase === "playing" && seatOf(state.turn)?.kind === "bot";

  useEffect(() => {
    if (!botTurn || !queueIdle || !state.awaitingRoll) return;
    const t = setTimeout(roll, 650);
    return () => clearTimeout(t);
  }, [botTurn, queueIdle, state.awaitingRoll, roll]);

  useEffect(() => {
    if (!botTurn || !queueIdle || state.rolling) return;
    const entries = Object.entries(state.movables);
    if (!entries.length) return;
    const t = setTimeout(() => {
      const turn = state.turn as PlayerColor;
      // Prefer bonus steps (10/20), then the piece furthest along, then the bigger step.
      let best: { id: number; choice: number; score: number } | null = null;
      for (const [key, choices] of entries) {
        const [color, idStr] = key.split("-");
        if (color !== turn) continue;
        const pos = state.pieces[key];
        for (const choice of choices) {
          const score = (choice > 6 ? 1000 : 0) + (pos ? progress(turn, pos) : 0) * 2 + choice;
          if (!best || score > best.score) best = { id: Number(idStr), choice, score };
        }
      }
      if (best) move(turn, best.id, best.choice);
    }, 520);
    return () => clearTimeout(t);
  }, [botTurn, queueIdle, state.rolling, state.movables, state.pieces, state.turn, move]);

  const humanCanRoll =
    state.phase === "playing" && seatOf(state.turn)?.kind === "human" && state.awaitingRoll && queueIdle;

  return { state, roll, move, humanCanRoll, queueIdle };
}
