// Geometry of the 2D Parcheesi board.
//
// The board is a 19 x 19 grid: four arms (3 cells wide, 8 cells long),
// four corner bases and a 3 x 3 centre with the goals.
// Coordinates returned here are cell-centre positions in grid units
// (0..19), so a renderer only has to scale them to its own size.
//
// The numbering matches parcheesi-service (src/game/Board.ts):
//   - shared path indices 0..67, start squares RED 0, GREEN 17, YELLOW 34, BLUE 51
//   - home entries RED 63, GREEN 12, YELLOW 29, BLUE 46
//   - safe squares 0, 7, 12, 17, 24, 29, 34, 41, 46, 51, 58, 63
//   - 7 home-column steps, then the goal
// Pieces move counter-clockwise; RED owns the bottom arm.

export type PlayerColor = "RED" | "GREEN" | "YELLOW" | "BLUE";

export type PiecePos =
  | { kind: "base" }
  | { kind: "track"; index: number }
  | { kind: "home"; index: number } // 0..6
  | { kind: "goal" };

export type Point = { x: number; y: number };

export const GRID = 19;
export const TRACK_LENGTH = 68;
export const HOME_LENGTH = 7;

export const SAFE_SQUARES = [0, 7, 12, 17, 24, 29, 34, 41, 46, 51, 58, 63];
export const START_SQUARE: Record<PlayerColor, number> = { RED: 0, GREEN: 17, YELLOW: 34, BLUE: 51 };
export const HOME_ENTRY: Record<PlayerColor, number> = { RED: 63, GREEN: 12, YELLOW: 29, BLUE: 46 };

/** Arm index of each colour: 0 bottom, 1 right, 2 top, 3 left. */
export const ARM: Record<PlayerColor, number> = { RED: 0, GREEN: 1, YELLOW: 2, BLUE: 3 };
export const COLORS_BY_ARM: PlayerColor[] = ["RED", "GREEN", "YELLOW", "BLUE"];

/** Seat colours the server hands out for 2, 3 and 4 players (see localRoom.ts). */
export function colorsForPlayers(count: number): PlayerColor[] {
  if (count === 2) return ["RED", "YELLOW"];
  return (["RED", "GREEN", "YELLOW", "BLUE"] as PlayerColor[]).slice(0, count);
}

const mod = (n: number, m: number) => ((n % m) + m) % m;

/** Rotate a point k quarter turns counter-clockwise around the board centre. */
export function rotate(p: Point, k: number): Point {
  let { x, y } = p;
  for (let i = 0; i < mod(k, 4); i++) {
    const nx = y;
    const ny = GRID - x;
    x = nx;
    y = ny;
  }
  return { x, y };
}

// --- Bottom arm (arm 0) in cell-centre coordinates -------------------------
const outward = (j: number): Point => ({ x: 8.5, y: 10.5 + j }); // j = 1..8, centre -> edge
const armEnd: Point = { x: 9.5, y: 18.5 };
const inward = (j: number): Point => ({ x: 10.5, y: 19.5 - j }); // j = 1..8, edge -> centre
const homeStep = (j: number): Point => ({ x: 9.5, y: 18.5 - j }); // j = 1..7

/** Shared-path index -> board point. Built once. */
export const TRACK_POINTS: Point[] = (() => {
  const pts: Point[] = new Array(TRACK_LENGTH);
  for (let k = 0; k < 4; k++) {
    for (let j = 1; j <= 8; j++) {
      pts[mod(17 * k + j - 14, TRACK_LENGTH)] = rotate(outward(j), k);
      pts[mod(17 * k + j - 5, TRACK_LENGTH)] = rotate(inward(j), k);
    }
    pts[mod(17 * k - 5, TRACK_LENGTH)] = rotate(armEnd, k);
  }
  return pts;
})();

export function homePoint(color: PlayerColor, index: number): Point {
  return rotate(homeStep(index + 1), ARM[color]);
}

/** Centre of a colour's base (corner square to the right of its arm). */
export function baseCenter(color: PlayerColor): Point {
  return rotate({ x: 15, y: 15 }, ARM[color]);
}

const BASE_SLOTS: Point[] = [
  { x: -1.35, y: -1.35 },
  { x: 1.35, y: -1.35 },
  { x: -1.35, y: 1.35 },
  { x: 1.35, y: 1.35 },
];

export function baseSlot(color: PlayerColor, slot: number): Point {
  const c = baseCenter(color);
  const o = BASE_SLOTS[slot % 4];
  return { x: c.x + o.x, y: c.y + o.y };
}

const GOAL_SLOTS: Point[] = [
  { x: 8.85, y: 10.45 },
  { x: 10.15, y: 10.45 },
  { x: 9.5, y: 10.6 },
  { x: 9.5, y: 10.1 },
];

export function goalSlot(color: PlayerColor, slot: number): Point {
  return rotate(GOAL_SLOTS[slot % 4], ARM[color]);
}

/** Direction of travel at a shared square, used to set two pieces side by side. */
export function laneOffset(p: Point, side: -1 | 1): Point {
  // Offsets across the lane: arms running vertically get an x offset, horizontal ones a y offset.
  const vertical = p.x >= 8 && p.x <= 11;
  const d = 0.24 * side;
  return vertical ? { x: p.x + d, y: p.y } : { x: p.x, y: p.y + d };
}

export function piecePoint(color: PlayerColor, pos: PiecePos, slot: number): Point {
  switch (pos.kind) {
    case "base":
      return baseSlot(color, slot);
    case "goal":
      return goalSlot(color, slot);
    case "home":
      return homePoint(color, pos.index);
    case "track":
      return TRACK_POINTS[mod(pos.index, TRACK_LENGTH)];
  }
}

/** Rough progress 0..76 used by the bot to rank its pieces. */
export function progress(color: PlayerColor, pos: PiecePos): number {
  if (pos.kind === "base") return -1;
  if (pos.kind === "goal") return 100;
  if (pos.kind === "home") return 69 + pos.index;
  return mod(pos.index - START_SQUARE[color], TRACK_LENGTH);
}

export function posKey(color: PlayerColor, pos: PiecePos): string {
  switch (pos.kind) {
    case "track":
      return `t${pos.index}`;
    case "home":
      return `h${color}${pos.index}`;
    case "goal":
      return `g${color}`;
    case "base":
      return `b${color}`;
  }
}
