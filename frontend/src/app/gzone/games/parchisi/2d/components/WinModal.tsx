"use client";

import { useEffect, useId, useMemo, useRef } from "react";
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

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-hidden bg-black/60 p-6"
      data-testid="win-modal"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      onKeyDown={onKeyDown}
    >
      {confetti.map((c, i) => (
        <span
          aria-hidden
          key={i}
          className={styles.confetti}
          style={{ left: `${c.left}%`, background: c.color, animationDelay: `${c.delay}s`, animationDuration: `${c.duration}s` }}
        />
      ))}
      <div ref={boxRef} className="w-full max-w-xs rounded-3xl bg-white p-6 text-center shadow-2xl">
        <div className="text-6xl" aria-hidden>
          🏆
        </div>
        <h2 id={titleId} className="mt-2 text-2xl font-black" style={{ color: p.dark }}>
          {winner.name} wins!
        </h2>
        <p className="mt-1 text-sm text-gray-500">All four {p.label.toLowerCase()} pieces made it home.</p>
        <div className="mt-5 flex flex-col gap-2">
          <button
            ref={firstRef}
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
