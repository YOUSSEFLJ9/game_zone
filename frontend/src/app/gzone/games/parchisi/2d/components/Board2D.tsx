"use client";

import { useMemo, useState } from "react";
import {

  COLORS_BY_ARM,
  GRID,
  HOME_ENTRY,
  HOME_LENGTH,
  SAFE_SQUARES,
  START_SQUARE,
  TRACK_POINTS,
  baseCenter,
  homePoint,
  laneOffset,
  piecePoint,
  posKey,
  rotate,
  type PiecePos,
  type PlayerColor,
  type Point,
} from "../lib/boardGeometry";
import { PALETTE, ACCENT } from "./theme";
import styles from "./parchisi2d.module.css";

type Props = {
  colors: PlayerColor[];
  pieces: Record<string, PiecePos>;
  movables: Record<string, number[]>;
  canPick: boolean;
  onPick: (color: PlayerColor, id: number, choice: number) => void;
  flash: { text: string; color: PlayerColor; id: number } | null;
};

const pct = (v: number) => `${(v / GRID) * 100}%`;
const TOKEN = 0.8;

function rectFromCorners(a: Point, b: Point) {
  return { x: Math.min(a.x, b.x), y: Math.min(a.y, b.y), w: Math.abs(a.x - b.x), h: Math.abs(a.y - b.y) };
}

/** Static board artwork, drawn once in grid units. */
export function BoardArt() {
  const startColor: Record<number, PlayerColor> = {};
  (Object.keys(START_SQUARE) as PlayerColor[]).forEach((c) => (startColor[START_SQUARE[c]] = c));
  const entries = new Set(Object.values(HOME_ENTRY));

  return (
    <svg viewBox={`0 0 ${GRID} ${GRID}`} className="absolute inset-0 h-full w-full" aria-hidden>
      <defs>
        <radialGradient id="pz-center" cx="50%" cy="50%" r="60%">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="100%" stopColor="#e8f8f8" />
        </radialGradient>
      </defs>
      <rect x={0} y={0} width={GRID} height={GRID} rx={0.6} fill="#fffaf0" />

      {/* bases */}
      {COLORS_BY_ARM.map((color, k) => {
        const r = rectFromCorners(rotate({ x: 11, y: 11 }, k), rotate({ x: 19, y: 19 }, k));
        const c = baseCenter(color);
        const p = PALETTE[color];
        return (
          <g key={`base-${color}`}>
            <rect x={r.x + 0.25} y={r.y + 0.25} width={r.w - 0.5} height={r.h - 0.5} rx={1.1} fill={p.main} />
            <rect x={r.x + 0.25} y={r.y + 0.25} width={r.w - 0.5} height={(r.h - 0.5) / 2} rx={1.1} fill="#fff" opacity={0.12} />
            <circle cx={c.x} cy={c.y} r={3.05} fill="#fff" />
            <circle cx={c.x} cy={c.y} r={2.75} fill={p.light} />
            {[-1.35, 1.35].flatMap((dx) =>
              [-1.35, 1.35].map((dy) => (
                <circle key={`${dx}${dy}`} cx={c.x + dx} cy={c.y + dy} r={0.55} fill="#fff" stroke={p.main} strokeWidth={0.12} />
              ))
            )}
          </g>
        );
      })}

      {/* shared track */}
      {TRACK_POINTS.map((pt, i) => {
        const owner = startColor[i];
        const safe = SAFE_SQUARES.includes(i);
        const fill = owner ? PALETTE[owner].main : entries.has(i) ? "#eef0ff" : "#ffffff";
        return (
          <g key={`t${i}`}>
            <rect x={pt.x - 0.5} y={pt.y - 0.5} width={1} height={1} fill={fill} stroke="#cfd3e8" strokeWidth={0.05} />
            {safe && (
              <circle
                cx={pt.x}
                cy={pt.y}
                r={0.26}
                fill="none"
                stroke={owner ? "#fff" : "#9aa3c7"}
                strokeWidth={0.07}
                strokeDasharray="0.12 0.08"
              />
            )}
          </g>
        );
      })}

      {/* home columns */}
      {COLORS_BY_ARM.map((color) =>
        Array.from({ length: HOME_LENGTH }, (_, i) => {
          const pt = homePoint(color, i);
          return (
            <rect
              key={`h${color}${i}`}
              x={pt.x - 0.5}
              y={pt.y - 0.5}
              width={1}
              height={1}
              fill={i % 2 ? PALETTE[color].main : PALETTE[color].light}
              stroke="#ffffff"
              strokeWidth={0.06}
            />
          );
        })
      )}

      {/* centre goals */}
      <rect x={8} y={8} width={3} height={3} fill="url(#pz-center)" />
      {COLORS_BY_ARM.map((color, k) => {
        const a = rotate({ x: 8, y: 11 }, k);
        const b = rotate({ x: 11, y: 11 }, k);
        return (
          <polygon
            key={`g${color}`}
            points={`${a.x},${a.y} ${b.x},${b.y} 9.5,9.5`}
            fill={PALETTE[color].main}
            stroke="#fff"
            strokeWidth={0.08}
          />
        );
      })}
      <circle cx={9.5} cy={9.5} r={0.62} fill="#fff" stroke={ACCENT} strokeWidth={0.1} />
      <text x={9.5} y={9.72} textAnchor="middle" fontSize={0.6} fontWeight={800} fill={ACCENT} fontFamily="Arial, sans-serif">
        GZ
      </text>
    </svg>
  );
}

export default function Board2D({ colors, pieces, movables, canPick, onPick, flash }: Props) {
  const [selected, setSelected] = useState<string | null>(null);

  // Where each token sits, with two tokens on one square set side by side.
  const layout = useMemo(() => {
    const groups: Record<string, string[]> = {};
    const goalOrder: Record<string, number> = {};
    for (const [key, pos] of Object.entries(pieces)) {
      const color = key.split("-")[0] as PlayerColor;
      if (pos.kind === "track" || pos.kind === "home") (groups[posKey(color, pos)] ??= []).push(key);
      if (pos.kind === "goal") goalOrder[key] = 0;
    }
    const goalCount: Record<string, number> = {};
    const out: Record<string, { p: Point; size: number }> = {};
    for (const key of Object.keys(pieces).sort()) {
      const [colorStr, idStr] = key.split("-");
      const color = colorStr as PlayerColor;
      const id = Number(idStr);
      const pos = pieces[key];
      let slot = id - 1;
      if (pos.kind === "goal") slot = goalCount[color] = (goalCount[color] ?? -1) + 1;
      let p = piecePoint(color, pos, slot);
      let size = TOKEN;
      if (pos.kind === "goal") size = 0.6;
      if (pos.kind === "base") size = 0.95;
      if (pos.kind === "track" || pos.kind === "home") {
        const g = groups[posKey(color, pos)];
        if (g && g.length > 1) {
          const idx = g.sort().indexOf(key);
          p = laneOffset(p, idx === 0 ? -1 : 1);
          size = 0.68;
        }
      }
      out[key] = { p, size };
    }
    return out;
  }, [pieces]);

  const selectedChoices = selected ? movables[selected] : undefined;

  return (
    <div
      className={`relative aspect-square w-full select-none rounded-xl ${styles.board}`}
      onClick={() => setSelected(null)}
      data-testid="board"
    >
      <BoardArt />

      {Object.keys(pieces)
        .filter((key) => colors.includes(key.split("-")[0] as PlayerColor))
        .map((key) => {
          const [colorStr, idStr] = key.split("-");
          const color = colorStr as PlayerColor;
          const l = layout[key];
          if (!l) return null;
          const choices = movables[key];
          const active = canPick && !!choices?.length;
          return (
            <button
              key={key}
              type="button"
              data-testid={`token-${key}`}
              data-movable={active ? "true" : "false"}
              aria-label={`${PALETTE[color].label} piece ${idStr}`}
              disabled={!active}
              className={`${styles.token} ${active ? styles.movable : ""}`}
              style={{
                left: pct(l.p.x - l.size / 2),
                top: pct(l.p.y - l.size / 2),
                width: pct(l.size),
                height: pct(l.size),
                zIndex: active ? 5 : 2,
                cursor: active ? "pointer" : "default",
              }}
              onClick={(e) => {
                e.stopPropagation();
                if (!active) return;
                if (choices.length === 1) {
                  setSelected(null);
                  onPick(color, Number(idStr), choices[0]);
                } else setSelected(key);
              }}
            >
              <span
                className={styles.tokenBody}
                style={{ background: `radial-gradient(circle at 35% 30%, ${PALETTE[color].light}, ${PALETTE[color].main} 55%, ${PALETTE[color].dark})` }}
              />
            </button>
          );
        })}

      {/* step picker when a piece can use either die */}
      {selected && selectedChoices && selectedChoices.length > 1 && layout[selected] && (
        <div
          className="absolute z-10 flex -translate-x-1/2 -translate-y-full gap-1.5 rounded-full bg-[#1f2346]/90 p-1.5 shadow-xl"
          style={{ left: pct(layout[selected].p.x), top: pct(layout[selected].p.y - 0.6) }}
          onClick={(e) => e.stopPropagation()}
        >
          {selectedChoices.map((c) => (
            <button
              key={c}
              type="button"
              data-testid={`choice-${c}`}
              className="h-9 w-9 rounded-full bg-white text-base font-extrabold text-[#1f2346] shadow active:scale-95"
              onClick={() => {
                const [color, id] = selected.split("-");
                setSelected(null);
                onPick(color as PlayerColor, Number(id), c);
              }}
            >
              {c}
            </button>
          ))}
        </div>
      )}

      {flash && (
        <div
          key={flash.id}
          className={`pointer-events-none absolute left-1/2 top-1/2 z-20 whitespace-nowrap rounded-2xl px-4 py-2 text-xl font-black text-white shadow-2xl ${styles.flash}`}
          style={{ background: PALETTE[flash.color].main, border: "3px solid #fff" }}
        >
          {flash.text}
        </div>
      )}
    </div>
  );
}

