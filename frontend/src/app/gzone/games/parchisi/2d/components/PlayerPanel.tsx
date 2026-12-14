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
  const right = align === "right";

  return (
    <div
      data-testid={`panel-${color}`}
      className={`flex flex-1 items-center gap-2 rounded-2xl p-2 ${styles.panel} ${right ? "flex-row-reverse text-right" : ""} ${
        isTurn ? `${styles.activePanel} scale-[1.03]` : "opacity-85"
      }`}
      style={
        {
          "--pc": p.main,
          background: isTurn
            ? `linear-gradient(160deg, ${p.main} 0%, ${p.dark} 70%, ${p.deep} 100%)`
            : undefined,
        } as React.CSSProperties
      }
    >
      <div className={`h-12 w-12 shrink-0 ${styles.avatar}`}>
        {isTurn && <span className={styles.turnRing} aria-hidden />}
        <div
          className={`flex h-full w-full items-center justify-center text-xl font-black text-white ${styles.avatarInner}`}
          style={{ background: `radial-gradient(circle at 35% 30%, ${p.light}, ${p.main} 55%, ${p.dark})`, textShadow: `0 2px 0 ${p.deep}` }}
          aria-hidden
        >
          {seat.kind === "bot" ? "🤖" : seat.name.trim().charAt(0).toUpperCase() || "?"}
        </div>
      </div>
      <div className="min-w-0 flex-1">
        <div className="truncate text-sm font-extrabold text-white drop-shadow">{seat.name}</div>
        <div className={`mt-0.5 flex items-center gap-1 ${right ? "justify-end" : ""}`} aria-label={`${home} of 4 pieces home`}>
          {[0, 1, 2, 3].map((i) => (
            <span
              key={i}
              className="h-2.5 w-2.5 rounded-full border border-white/70"
              style={{
                background: i < home ? `radial-gradient(circle at 35% 30%, #fff3b0, #ffcf3d 55%, #c98a00)` : "rgba(0,0,0,0.25)",
                boxShadow: i < home ? "0 0 6px rgba(255,210,80,0.9)" : undefined,
              }}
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
              className={`rounded-2xl px-4 py-2 text-sm font-black uppercase tracking-wide text-[#5a2d00] ${styles.goldButton} ${styles.rollButton}`}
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
