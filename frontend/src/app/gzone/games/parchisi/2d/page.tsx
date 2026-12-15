"use client";

// 2D Parcheesi: a mobile-first board that plays on parcheesi-service's
// local game rules (same socket events as the 3D local game).

import { useCallback, useState } from "react";
import { useRouter } from "next/navigation";
import { colorsForPlayers, type PlayerColor } from "./lib/boardGeometry";
import { useParchisi2D, type Seat, type SeatKind } from "./lib/useParchisi2D";
import Board2D from "./components/Board2D";
import MovePicker from "./components/MovePicker";
import PlayerPanel from "./components/PlayerPanel";
import WinModal from "./components/WinModal";
import { PALETTE } from "./components/theme";
import { isDemoMode } from "@/utils/demoMode";
import styles from "./components/parchisi2d.module.css";

const BOT_NAMES = ["Nova", "Pixel", "Rook"];

function defaultSeats(count: number): Seat[] {
  let bot = 0;
  return colorsForPlayers(count).map((color, i) =>
    i === 0 ? { color, name: "You", kind: "human" } : { color, name: BOT_NAMES[bot++], kind: "bot" }
  );
}

function Setup({ onStart, onBack }: { onStart: (seats: Seat[]) => void; onBack: () => void }) {
  const [count, setCount] = useState(4);
  const [seats, setSeats] = useState<Seat[]>(() => defaultSeats(4));

  const changeCount = (n: number) => {
    setCount(n);
    setSeats(defaultSeats(n));
  };
  const toggle = (i: number) =>
    setSeats((s) =>
      s.map((seat, j) => {
        if (j !== i) return seat;
        const kind: SeatKind = seat.kind === "human" ? "bot" : "human";
        const name = kind === "bot" ? BOT_NAMES[(j + 2) % 3] : j === 0 ? "You" : `Player ${j + 1}`;
        return { ...seat, kind, name };
      })
    );

  return (
    <div className="mx-auto flex w-full max-w-sm flex-col gap-5 px-5 pb-8 pt-4">
      <button type="button" onClick={onBack} className="self-start text-sm font-semibold text-white/70">
        ‹ Parcheesi
      </button>
      <div className="text-center">
        <div className={`mx-auto mb-4 grid h-20 w-20 grid-cols-2 gap-1 rotate-45 rounded-2xl p-1.5 ${styles.frame}`}>
          {(["YELLOW", "GREEN", "BLUE", "RED"] as PlayerColor[]).map((c) => (
            <span key={c} className="rounded-lg" style={{ background: PALETTE[c].main }} />
          ))}
        </div>
        <h1 className={`text-4xl ${styles.title}`}>Parcheesi</h1>
        <p className="mt-1 text-sm text-white/60">Classic board, quick turns, made for your phone.</p>
      </div>

      <div className={`rounded-3xl p-4 ${styles.panel}`}>
        <div className="mb-2 text-xs font-bold uppercase tracking-widest text-white/50">Players</div>
        <div className="grid grid-cols-3 gap-2">
          {[2, 3, 4].map((n) => (
            <button
              key={n}
              type="button"
              data-testid={`players-${n}`}
              onClick={() => changeCount(n)}
              className={`rounded-2xl py-3 text-lg font-black transition ${count === n ? `${styles.goldButton} text-[#5a2d00]` : "bg-black/25 text-white"}`}
            >
              {n}
            </button>
          ))}
        </div>

        <div className="mt-4 flex flex-col gap-2">
          {seats.map((seat, i) => (
            <div key={seat.color} className="flex items-center gap-3 rounded-2xl bg-black/20 p-2 pr-3">
              <span
                className="h-9 w-9 rounded-full border-2 border-white shadow-md"
                style={{ background: `radial-gradient(circle at 35% 30%, ${PALETTE[seat.color].light}, ${PALETTE[seat.color].main} 55%, ${PALETTE[seat.color].dark})` }}
              />
              <div className="flex-1">
                <div className="text-sm font-bold text-white">{seat.name}</div>
                <div className="text-xs text-white/50">{PALETTE[seat.color].label}</div>
              </div>
              <button
                type="button"
                onClick={() => toggle(i)}
                className="rounded-full px-3 py-1 text-xs font-bold"
                style={{ background: seat.kind === "human" ? PALETTE[seat.color].dark : "rgba(255,255,255,0.15)", color: "#fff" }}
              >
                {seat.kind === "human" ? "Person" : "Computer"}
              </button>
            </div>
          ))}
        </div>
      </div>

      <button
        type="button"
        data-testid="start"
        onClick={() => onStart(seats)}
        className={`rounded-3xl py-4 text-2xl font-black uppercase tracking-wider text-[#5a2d00] ${styles.goldButton}`}
      >
        Play
      </button>
      <p className="text-center text-xs text-white/40">Everyone plays on this device. Computer seats move on their own.</p>
    </div>
  );
}

function Game({ seats, onExit, onRestart }: { seats: Seat[]; onExit: () => void; onRestart: () => void }) {
  const { state, roll, move, humanCanRoll, queueIdle } = useParchisi2D(seats);
  const colors = seats.map((s) => s.color);
  const seatOf = (c: PlayerColor) => seats.find((s) => s.color === c);
  const turnSeat = state.turn ? seatOf(state.turn) : undefined;
  const humanTurn = turnSeat?.kind === "human";
  const canPick = humanTurn && queueIdle && !state.rolling;
  // While the win screen is open, the game behind it can't be focused or clicked.
  const over = state.phase === "over";

  const panel = (color: PlayerColor, align: "left" | "right") => (
    <PlayerPanel
      seat={seatOf(color)}
      color={color}
      pieces={state.pieces}
      isTurn={state.turn === color && state.phase === "playing"}
      dice={state.dice}
      rolling={state.rolling}
      canRoll={humanCanRoll && state.turn === color}
      onRoll={roll}
      align={align}
    />
  );

  let hint = "";
  if (state.phase === "connecting") hint = state.message ?? "Connecting to the game server…";
  else if (state.phase === "starting") hint = "Shuffling the pieces… get ready!";
  else if (state.phase === "error") hint = state.message ?? "Something went wrong.";
  else if (humanTurn && humanCanRoll) hint = `${turnSeat?.name === "You" ? "Your" : `${turnSeat?.name}'s`} turn: tap Roll`;
  else if (humanTurn && Object.keys(state.movables).length && canPick) hint = "Tap a bouncing piece, or pick a move below";
  else if (turnSeat) hint = `${turnSeat.name === "You" ? "You are" : `${turnSeat.name} is`} playing…`;

  return (
    <div className={`flex min-h-full w-full flex-col items-center gap-2 px-3 pb-3 pt-2 ${styles.game}`}>
      <header className="flex w-full max-w-md items-center gap-2" inert={over}>
        <button
          type="button"
          onClick={onExit}
          className="h-9 w-9 rounded-full border border-white/25 bg-white/10 text-xl font-bold text-white"
          aria-label="Leave game"
        >
          ‹
        </button>
        <div className={`flex-1 text-center text-2xl ${styles.title}`}>Parcheesi</div>
        <div className="h-9 w-9" />
      </header>

      {/* Grid areas: panels above and below the board when the screen is tall,
          beside it when the screen is wide (see .arena in the CSS module). */}
      <div className={styles.arena} inert={over}>
        <div className={styles.seatYellow}>{panel("YELLOW", "left")}</div>
        <div className={styles.seatGreen}>{panel("GREEN", "right")}</div>

        <div className={`relative ${styles.boardSlot}`}>
          <Board2D
            colors={colors}
            pieces={state.pieces}
            movables={state.movables}
            canPick={!!canPick}
            onPick={move}
            flash={state.flash}
          />
          {(state.phase === "connecting" || state.phase === "starting" || state.phase === "error") && (
            <div className="absolute inset-0 z-20 flex items-center justify-center rounded-[6%] bg-[#1a0637]/55 backdrop-blur-[2px]">
              <div className={`rounded-2xl px-5 py-3 text-center text-sm font-black text-[#5a2d00] ${styles.goldButton}`}>{hint}</div>
            </div>
          )}
        </div>

        <div className={styles.seatBlue}>{panel("BLUE", "left")}</div>
        <div className={styles.seatRed}>{panel("RED", "right")}</div>
      </div>

      <div className="mt-1 min-h-[1.5rem] text-center text-sm font-bold text-amber-100 drop-shadow" data-testid="hint" inert={over}>
        {state.phase === "playing" ? hint : ""}
      </div>

      {canPick && state.phase === "playing" && <MovePicker movables={state.movables} onPick={move} />}

      {state.phase === "over" && state.winner && <WinModal winner={state.winner} onAgain={onRestart} onMenu={onExit} />}
    </div>
  );
}

export default function Parchisi2DPage() {
  const router = useRouter();
  const [seats, setSeats] = useState<Seat[] | null>(null);
  const [round, setRound] = useState(0);

  const start = useCallback((s: Seat[]) => {
    setSeats(s.map((x) => ({ ...x })));
    setRound((r) => r + 1);
  }, []);

  return (
    <div className={`fixed inset-0 z-40 overflow-y-auto ${styles.screen}`} data-testid="parchisi-2d">
      {seats ? (
        // A new seats array (and key) per round starts a fresh server game.
        <Game key={round} seats={seats} onExit={() => setSeats(null)} onRestart={() => start(seats)} />
      ) : (
        <Setup onStart={start} onBack={() => router.push(isDemoMode() ? "/gzone" : "/gzone/games/parchisi")} />
      )}
    </div>
  );
}
