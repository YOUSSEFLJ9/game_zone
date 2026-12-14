"use client";

import type { PiecePos, PlayerColor } from "../lib/boardGeometry";
import type { Seat } from "../lib/useParchisi2D";
import { PALETTE } from "./theme";
import { DicePair } from "./Dice";
import styles from "./parchisi2d.module.css";

type Props = {
  seat: Seat | undefined;
  color: PlayerColor;
  pieces: Record<string, PiecePos>;
  isTurn: boolean;
  dice: [number, number] | null;
  rolling: boolean;
  canRoll: boolean;
  onRoll: () => void;
  align: "left" | "right";
};

export default function PlayerPanel({ seat, color, pieces, isTurn, dice, rolling, canRoll, onRoll, align }: Props) {
  const p = PALETTE[color];
  if (!seat) return <div className="flex-1" />;

  const home = [1, 2, 3, 4].filter((id) => pieces[`${color}-${id}`]?.kind === "goal").length;
  const avatar = seat.kind === "bot" ? "🤖" : "🙂";

  return (
    <div
      data-testid={`panel-${color}`}
      className={`flex flex-1 items-center gap-2 rounded-2xl p-2 transition-all ${align === "right" ? "flex-row-reverse text-right" : ""} ${
        isTurn ? `${styles.activePanel} scale-[1.02]` : "opacity-80"
      }`}
      style={{
        background: isTurn ? `linear-gradient(135deg, ${p.main}, ${p.dark})` : "rgba(255,255,255,0.08)",
        border: `2px solid ${isTurn ? "#fff" : p.main}`,
      }}
    >
      <div
        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-2xl"
        style={{ background: p.light, border: `3px solid ${p.main}` }}
      >
        {avatar}
      </div>
      <div className="min-w-0 flex-1">
        <div className="truncate text-sm font-extrabold text-white">{seat.name}</div>
        <div className={`flex gap-1 ${align === "right" ? "justify-end" : ""}`}>
          {[0, 1, 2, 3].map((i) => (
            <span
              key={i}
              className="h-2 w-2 rounded-full"
              style={{ background: i < home ? "#fff" : "rgba(255,255,255,0.3)" }}
            />
          ))}
        </div>
      </div>
      {isTurn && (
        <div className="shrink-0">
          {canRoll ? (
            <button
              type="button"
              data-testid="roll"
              onClick={onRoll}
              className={`rounded-xl bg-white px-3 py-2 text-sm font-black uppercase tracking-wide shadow-lg active:scale-95 ${styles.rollButton}`}
              style={{ color: p.dark }}
            >
              Roll
            </button>
          ) : (
            <div className="origin-center scale-[0.8]">
              <DicePair dice={dice} rolling={rolling} />
            </div>
          )}
        </div>
      )}
    </div>
  );
}
