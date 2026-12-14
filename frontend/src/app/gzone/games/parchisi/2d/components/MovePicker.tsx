"use client";

import type { PlayerColor } from "../lib/boardGeometry";
import { PALETTE } from "./theme";
import styles from "./parchisi2d.module.css";

/**
 * A row of large buttons, one per legal move, under the board. Pieces on a
 * phone can be small and close together, so this gives every move a target
 * at least 44px tall, and a clear name for screen readers.
 */
export default function MovePicker({
  movables,
  onPick,
}: {
  movables: Record<string, number[]>;
  onPick: (color: PlayerColor, id: number, choice: number) => void;
}) {
  const moves = Object.entries(movables)
    .sort(([a], [b]) => a.localeCompare(b))
    .flatMap(([key, choices]) => choices.map((choice) => ({ key, choice })));
  if (!moves.length) return null;

  return (
    <div className="flex w-full max-w-md flex-wrap justify-center gap-2" role="group" aria-label="Pick a move" data-testid="move-picker">
      {moves.map(({ key, choice }) => {
        const [colorStr, idStr] = key.split("-");
        const color = colorStr as PlayerColor;
        const p = PALETTE[color];
        return (
          <button
            key={`${key}-${choice}`}
            type="button"
            data-testid={`pick-${key}-${choice}`}
            onClick={() => onPick(color, Number(idStr), choice)}
            className={`flex min-h-11 min-w-11 items-center gap-2 rounded-full px-3 py-2 text-sm font-extrabold text-[#5a2d00] ${styles.goldButton}`}
            aria-label={`Move ${p.label.toLowerCase()} piece ${idStr} ${choice} steps`}
          >
            <span aria-hidden className="h-4 w-4 rounded-full border-2 border-white shadow" style={{ background: p.main }} />
            {idStr} → {choice}
          </button>
        );
      })}
    </div>
  );
}
