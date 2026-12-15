"use client";

import { useEffect, useMemo, useRef, useState } from "react";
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
import { GOLD, PALETTE, starPoints } from "./theme";
import styles from "./parchisi2d.module.css";

type Props = {
  colors: PlayerColor[];
  pieces: Record<string, PiecePos>;
  movables: Record<string, number[]>;
  canPick: boolean;
  onPick: (color: PlayerColor, id: number, choice: number) => void;
  flash: { text: string; color: PlayerColor; id: number } | null;
};

type Burst = { id: number; p: Point; color: string; kind: "capture" | "goal" };

const pct = (v: number) => `${(v / GRID) * 100}%`;
const TOKEN = 0.82;

function rectFromCorners(a: Point, b: Point) {
  return { x: Math.min(a.x, b.x), y: Math.min(a.y, b.y), w: Math.abs(a.x - b.x), h: Math.abs(a.y - b.y) };
}

/** A polygon given in bottom-arm coordinates, turned to arm k. */
function armPolygon(points: Point[], k: number) {
  return points.map((p) => rotate(p, k)).map((p) => `${p.x},${p.y}`).join(" ");
}

/** Static board artwork, drawn once in grid units. */
export function BoardArt() {
  const startColor: Record<number, PlayerColor> = {};
  (Object.keys(START_SQUARE) as PlayerColor[]).forEach((c) => (startColor[START_SQUARE[c]] = c));
  const entryColor: Record<number, PlayerColor> = {};
  (Object.keys(HOME_ENTRY) as PlayerColor[]).forEach((c) => (entryColor[HOME_ENTRY[c]] = c));

  return (
    <svg viewBox={`0 0 ${GRID} ${GRID}`} className="absolute inset-0 h-full w-full" aria-hidden>
      <defs>
        {COLORS_BY_ARM.map((c) => (
          <linearGradient key={c} id={`pz-gloss-${c}`} x1="0" y1="0" x2="0.35" y2="1">
            <stop offset="0%" stopColor={PALETTE[c].light} stopOpacity={0.9} />
            <stop offset="22%" stopColor={PALETTE[c].main} />
            <stop offset="100%" stopColor={PALETTE[c].dark} />
          </linearGradient>
        ))}
        <linearGradient id="pz-tile" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="100%" stopColor="#f1e9d8" />
        </linearGradient>
        <radialGradient id="pz-felt" cx="50%" cy="50%" r="75%">
          <stop offset="0%" stopColor="#fffdf6" />
          <stop offset="100%" stopColor="#f6ecd4" />
        </radialGradient>
        <radialGradient id="pz-star" cx="40%" cy="35%" r="70%">
          <stop offset="0%" stopColor={GOLD.light} />
          <stop offset="60%" stopColor={GOLD.main} />
          <stop offset="100%" stopColor={GOLD.dark} />
        </radialGradient>
        <linearGradient id="pz-shine" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#fff" stopOpacity={0.55} />
          <stop offset="100%" stopColor="#fff" stopOpacity={0} />
        </linearGradient>
        <filter id="pz-drop" x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="0" dy="0.12" stdDeviation="0.12" floodColor="#000" floodOpacity="0.35" />
        </filter>
      </defs>

      <rect x={0} y={0} width={GRID} height={GRID} rx={0.5} fill="url(#pz-felt)" />

      {/* bases: glossy coloured yards with a raised plate and four piece slots */}
      {COLORS_BY_ARM.map((color, k) => {
        const r = rectFromCorners(rotate({ x: 11, y: 11 }, k), rotate({ x: 19, y: 19 }, k));
        const c = baseCenter(color);
        const p = PALETTE[color];
        return (
          <g key={`base-${color}`}>
            <rect x={r.x + 0.2} y={r.y + 0.2} width={r.w - 0.4} height={r.h - 0.4} rx={1.2} fill={`url(#pz-gloss-${color})`} />
            <rect x={r.x + 0.2} y={r.y + 0.2} width={r.w - 0.4} height={r.h - 0.4} rx={1.2} fill="none" stroke={p.deep} strokeOpacity={0.35} strokeWidth={0.12} />
            <rect x={c.x - 2.85} y={c.y - 2.85} width={5.7} height={5.7} rx={1.1} fill={p.dark} opacity={0.55} transform="translate(0 0.18)" />
            <rect x={c.x - 2.85} y={c.y - 2.85} width={5.7} height={5.7} rx={1.1} fill="#fffaf0" />
            <rect x={c.x - 2.85} y={c.y - 2.85} width={5.7} height={2.4} rx={1.1} fill="url(#pz-shine)" />
            {[-1.35, 1.35].flatMap((dx) =>
              [-1.35, 1.35].map((dy) => (
                <g key={`${dx}${dy}`}>
                  <circle cx={c.x + dx} cy={c.y + dy} r={0.78} fill={p.light} />
                  <circle cx={c.x + dx} cy={c.y + dy} r={0.66} fill={p.main} opacity={0.22} />
                  <circle cx={c.x + dx} cy={c.y + dy + 0.06} r={0.66} fill="none" stroke={p.deep} strokeOpacity={0.35} strokeWidth={0.1} />
                </g>
              ))
            )}
          </g>
        );
      })}

      {/* shared track */}
      {TRACK_POINTS.map((pt, i) => {
        const owner = startColor[i];
        const safe = SAFE_SQUARES.includes(i);
        return (
          <g key={`t${i}`}>
            <rect
              x={pt.x - 0.47}
              y={pt.y - 0.47}
              width={0.94}
              height={0.94}
              rx={0.14}
              fill={owner ? `url(#pz-gloss-${owner})` : "url(#pz-tile)"}
              stroke={owner ? PALETTE[owner].dark : "#d9ccb0"}
              strokeWidth={0.05}
            />
            {safe && !owner && (
              <polygon points={starPoints(pt.x, pt.y + 0.02, 0.34)} fill="url(#pz-star)" stroke={GOLD.deep} strokeWidth={0.04} filter="url(#pz-drop)" />
            )}
            {owner && <polygon points={starPoints(pt.x, pt.y + 0.02, 0.32)} fill="#fff" opacity={0.95} />}
            {entryColor[i] && (
              <circle cx={pt.x} cy={pt.y} r={0.14} fill={PALETTE[entryColor[i]].main} opacity={0.8} />
            )}
          </g>
        );
      })}

      {/* home columns: glossy lanes with an arrow into the goal */}
      {COLORS_BY_ARM.map((color, k) =>
        Array.from({ length: HOME_LENGTH }, (_, i) => {
          const pt = homePoint(color, i);
          return (
            <g key={`h${color}${i}`}>
              <rect
                x={pt.x - 0.47}
                y={pt.y - 0.47}
                width={0.94}
                height={0.94}
                rx={0.14}
                fill={`url(#pz-gloss-${color})`}
                stroke={PALETTE[color].dark}
                strokeWidth={0.05}
              />
              {i === 0 && (
                <polygon
                  points={armPolygon(
                    [
                      { x: 9.5, y: 17.2 },
                      { x: 9.85, y: 17.7 },
                      { x: 9.15, y: 17.7 },
                    ],
                    k
                  )}
                  fill="#fff"
                  opacity={0.9}
                />
              )}
            </g>
          );
        })
      )}

      {/* centre goal: four glossy triangles around a gold star */}
      <rect x={8} y={8} width={3} height={3} fill="#fff" />
      {COLORS_BY_ARM.map((color, k) => (
        <polygon
          key={`g${color}`}
          points={armPolygon(
            [
              { x: 8, y: 11 },
              { x: 11, y: 11 },
              { x: 9.5, y: 9.5 },
            ],
            k
          )}
          fill={`url(#pz-gloss-${color})`}
          stroke="#fff"
          strokeWidth={0.07}
        />
      ))}
      <circle cx={9.5} cy={9.5} r={0.72} fill="#fff" filter="url(#pz-drop)" />
      <polygon points={starPoints(9.5, 9.55, 0.58)} fill="url(#pz-star)" stroke={GOLD.deep} strokeWidth={0.04} />
    </svg>
  );
}

export default function Board2D({ colors, pieces, movables, canPick, onPick, flash }: Props) {
  const [selected, setSelected] = useState<string | null>(null);
  const [bursts, setBursts] = useState<Burst[]>([]);
  const prevPieces = useRef(pieces);
  const burstId = useRef(0);

  // Where each token sits, with two tokens on one square set side by side.
  const layout = useMemo(() => {
    const groups: Record<string, string[]> = {};
    for (const [key, pos] of Object.entries(pieces)) {
      const color = key.split("-")[0] as PlayerColor;
      if (pos.kind === "track" || pos.kind === "home") (groups[posKey(color, pos)] ??= []).push(key);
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
      if (pos.kind === "goal") size = 0.62;
      if (pos.kind === "base") size = 1.08;
      if (pos.kind === "track" || pos.kind === "home") {
        const g = groups[posKey(color, pos)];
        if (g && g.length > 1) {
          const idx = g.sort().indexOf(key);
          p = laneOffset(p, idx === 0 ? -1 : 1);
          size = 0.7;
        }
      }
      out[key] = { p, size };
    }
    return out;
  }, [pieces]);

  // Capture and goal bursts, where the piece was hit or where it arrived.
  useEffect(() => {
    const before = prevPieces.current;
    prevPieces.current = pieces;
    const fresh: Burst[] = [];
    for (const [key, pos] of Object.entries(pieces)) {
      const old = before[key];
      if (!old || old.kind === pos.kind) continue;
      const color = key.split("-")[0] as PlayerColor;
      if (pos.kind === "base" && old.kind === "track") {
        fresh.push({ id: ++burstId.current, p: piecePoint(color, old, 0), color: PALETTE[color].main, kind: "capture" });
      } else if (pos.kind === "goal") {
        fresh.push({ id: ++burstId.current, p: { x: 9.5, y: 9.5 }, color: GOLD.main, kind: "goal" });
      }
    }
    if (!fresh.length) return;
    setBursts((b) => [...b, ...fresh]);
    const ids = new Set(fresh.map((f) => f.id));
    // Not cleared when pieces change again: the next step comes sooner than this.
    setTimeout(() => setBursts((b) => b.filter((x) => !ids.has(x.id))), 900);
  }, [pieces]);

  const selectedChoices = selected ? movables[selected] : undefined;

  return (
    <div className={`relative aspect-square w-full select-none ${styles.frame}`} data-testid="board">
      <div className={`relative h-full w-full ${styles.board}`} onClick={() => setSelected(null)}>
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
            const p = PALETTE[color];
            const pos = pieces[key];
            return (
              <button
                key={key}
                type="button"
                data-testid={`token-${key}`}
                data-movable={active ? "true" : "false"}
                aria-label={`${p.label} piece ${idStr}`}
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
                <span className={styles.tokenShadow} />
                {/* Re-keyed on every square, so each step plays one hop with a squash. */}
                <span key={posKey(color, pos)} className={styles.tokenHop}>
                  <span
                    className={styles.tokenBody}
                    style={
                      {
                        "--tk-light": p.light,
                        "--tk-main": p.main,
                        "--tk-dark": p.dark,
                        "--tk-deep": p.deep,
                      } as React.CSSProperties
                    }
                  />
                </span>
              </button>
            );
          })}

        {bursts.map((b) => (
          <div
            key={b.id}
            aria-hidden
            className={`${styles.burst} ${b.kind === "goal" ? styles.burstGoal : ""}`}
            style={{ left: pct(b.p.x), top: pct(b.p.y), "--burst": b.color } as React.CSSProperties}
          >
            {Array.from({ length: 10 }, (_, i) => (
              <span key={i} style={{ "--a": `${i * 36}deg` } as React.CSSProperties} />
            ))}
          </div>
        ))}

        {/* step picker when a piece can use either die */}
        {selected && selectedChoices && selectedChoices.length > 1 && layout[selected] && (
          <div
            className="absolute z-10 flex -translate-x-1/2 -translate-y-full gap-1.5 rounded-full bg-[#2a0f4d]/90 p-1.5 shadow-xl ring-2 ring-amber-300"
            style={{ left: pct(layout[selected].p.x), top: pct(layout[selected].p.y - 0.6) }}
            onClick={(e) => e.stopPropagation()}
          >
            {selectedChoices.map((c) => (
              <button
                key={c}
                type="button"
                data-testid={`choice-${c}`}
                className={`h-9 w-9 rounded-full text-base font-extrabold text-[#4a2600] active:scale-95 ${styles.goldButton}`}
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
          <div key={flash.id} className={`pointer-events-none absolute left-1/2 top-1/2 z-20 ${styles.reward}`}>
            <svg viewBox="0 0 2 2" className={styles.rewardStar} aria-hidden>
              <polygon points={starPoints(1, 1.05, 0.95)} fill={GOLD.main} stroke={GOLD.deep} strokeWidth={0.08} />
            </svg>
            <span className={styles.rewardText} style={{ "--rw": PALETTE[flash.color].dark } as React.CSSProperties}>
              {flash.text}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
