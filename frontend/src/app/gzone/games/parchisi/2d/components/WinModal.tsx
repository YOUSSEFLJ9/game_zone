"use client";

import { useMemo } from "react";
import type { Seat } from "../lib/useParchisi2D";
import { PALETTE } from "./theme";
import styles from "./parchisi2d.module.css";

export default function WinModal({ winner, onAgain, onMenu }: { winner: Seat; onAgain: () => void; onMenu: () => void }) {
  const p = PALETTE[winner.color];
  const confetti = useMemo(
    () =>
      Array.from({ length: 40 }, (_, i) => ({
        left: Math.random() * 100,
        delay: Math.random() * 0.8,
        duration: 1.8 + Math.random() * 1.6,
        color: Object.values(PALETTE)[i % 4].main,
      })),
    []
  );
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-hidden bg-black/60 p-6" data-testid="win-modal">
      {confetti.map((c, i) => (
        <span
          key={i}
          className={styles.confetti}
          style={{ left: `${c.left}%`, background: c.color, animationDelay: `${c.delay}s`, animationDuration: `${c.duration}s` }}
        />
      ))}
      <div className="w-full max-w-xs rounded-3xl bg-white p-6 text-center shadow-2xl">
        <div className="text-6xl">🏆</div>
        <h2 className="mt-2 text-2xl font-black" style={{ color: p.dark }}>
          {winner.name} wins!
        </h2>
        <p className="mt-1 text-sm text-gray-500">All four {p.label.toLowerCase()} pieces made it home.</p>
        <div className="mt-5 flex flex-col gap-2">
          <button
            type="button"
            onClick={onAgain}
            className="rounded-2xl py-3 font-extrabold text-white shadow-lg active:scale-95"
            style={{ background: p.main }}
          >
            Play again
          </button>
          <button type="button" onClick={onMenu} className="rounded-2xl bg-gray-100 py-3 font-bold text-gray-700 active:scale-95">
            Back to menu
          </button>
        </div>
      </div>
    </div>
  );
}
