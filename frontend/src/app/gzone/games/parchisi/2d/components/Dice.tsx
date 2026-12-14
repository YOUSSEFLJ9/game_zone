"use client";

import { useEffect, useState } from "react";
import styles from "./parchisi2d.module.css";

const PIPS: Record<number, number[]> = {
  1: [4],
  2: [0, 8],
  3: [0, 4, 8],
  4: [0, 2, 6, 8],
  5: [0, 2, 4, 6, 8],
  6: [0, 2, 3, 5, 6, 8],
};

export function Die({ value, rolling, delay = 0 }: { value: number; rolling: boolean; delay?: number }) {
  // While rolling, flick through random faces so the die feels alive.
  const [face, setFace] = useState(value);
  useEffect(() => {
    if (!rolling) {
      setFace(value);
      return;
    }
    const t = setInterval(() => setFace(1 + Math.floor(Math.random() * 6)), 80);
    return () => clearInterval(t);
  }, [rolling, value]);

  return (
    <div
      className={`${styles.die} ${rolling ? styles.rolling : ""}`}
      style={{ animationDelay: `${delay}ms` }}
      aria-label={`Die showing ${value}`}
    >
      {Array.from({ length: 9 }, (_, i) =>
        (PIPS[face] ?? []).includes(i) ? <span key={i} className={styles.pip} /> : <span key={i} />
      )}
    </div>
  );
}

export function DicePair({ dice, rolling }: { dice: [number, number] | null; rolling: boolean }) {
  const [a, b] = dice ?? [6, 6];
  return (
    <div className="flex gap-2" data-testid="dice">
      <Die value={a} rolling={rolling} />
      <Die value={b} rolling={rolling} delay={60} />
    </div>
  );
}
