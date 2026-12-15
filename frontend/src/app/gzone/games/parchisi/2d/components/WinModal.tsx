"use client";

import { useEffect, useId, useMemo, useRef } from "react";
import type { Seat } from "../lib/useParchisi2D";
import { PALETTE } from "./theme";
import styles from "./parchisi2d.module.css";

const COLORS = [...Object.values(PALETTE).map((c) => c.main), "#ffd23f", "#ffffff"];

export default function WinModal({ winner, onAgain, onMenu }: { winner: Seat; onAgain: () => void; onMenu: () => void }) {
  const p = PALETTE[winner.color];
  const confetti = useMemo(
    () =>
      Array.from({ length: 70 }, (_, i) => ({
        left: Math.random() * 100,
        delay: Math.random() * 1.2,
        duration: 2 + Math.random() * 2,
        color: COLORS[i % COLORS.length],
        round: i % 3 === 0,
      })),
    []
  );
  const titleId = useId();
  const boxRef = useRef<HTMLDivElement>(null);
  const firstRef = useRef<HTMLButtonElement>(null);

  // Move focus into the dialog when it opens, and give it back afterwards.
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    firstRef.current?.focus();
    return () => previous?.focus?.();
  }, []);

  // Keep Tab and Shift+Tab inside the dialog. Escape goes back to the menu.
  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") {
      e.preventDefault();
      onMenu();
      return;
    }
    if (e.key !== "Tab" || !boxRef.current) return;
    const items = Array.from(boxRef.current.querySelectorAll<HTMLElement>("button:not([disabled])"));
    if (!items.length) return;
    const first = items[0];
    const last = items[items.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  };

  const human = winner.kind === "human";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-hidden bg-[#12002a]/75 p-6"
      data-testid="win-modal"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      onKeyDown={onKeyDown}
    >
      <div className={styles.rays} aria-hidden />
      {confetti.map((c, i) => (
        <span
          aria-hidden
          key={i}
          className={styles.confetti}
          style={{
            left: `${c.left}%`,
            background: c.color,
            borderRadius: c.round ? "9999px" : undefined,
            animationDelay: `${c.delay}s`,
            animationDuration: `${c.duration}s`,
          }}
        />
      ))}
      <div ref={boxRef} className={`relative w-full max-w-xs rounded-3xl px-6 pb-6 pt-4 text-center ${styles.winCard}`}>
        <div className={`text-7xl ${styles.trophy}`} aria-hidden>
          🏆
        </div>
        <div className={`-mt-1 ${styles.ribbon}`}>{human ? "VICTORY" : "GAME OVER"}</div>
        <h2 id={titleId} className="mt-3 text-2xl font-black text-white" style={{ textShadow: `0 2px 0 ${p.deep}` }}>
          {winner.name === "You" ? "You win!" : `${winner.name} wins!`}
        </h2>
        <p className="mt-1 text-sm text-white/70">All four {p.label.toLowerCase()} pieces made it home.</p>
        <div className="mt-3 flex items-center justify-center gap-2 text-lg font-black text-amber-200">
          <span className={styles.coin} aria-hidden>
            ★
          </span>
          +100
        </div>
        <div className="mt-5 flex flex-col gap-2">
          <button
            ref={firstRef}
            type="button"
            onClick={onAgain}
            className={`rounded-2xl py-3 text-lg font-black text-[#5a2d00] ${styles.goldButton}`}
          >
            Play again
          </button>
          <button
            type="button"
            onClick={onMenu}
            className="rounded-2xl border-2 border-white/30 bg-white/10 py-3 font-bold text-white active:scale-95"
          >
            Back to menu
          </button>
        </div>
      </div>
    </div>
  );
}
