import type { PlayerColor } from "../lib/boardGeometry";

/** Bright, glossy palette for the 2D board (original to GameZone). */
export const PALETTE: Record<
  PlayerColor,
  { main: string; light: string; dark: string; deep: string; label: string }
> = {
  RED: { main: "#f2304a", light: "#ffd5dc", dark: "#b8102a", deep: "#6e0717", label: "Ruby" },
  GREEN: { main: "#1fc45a", light: "#cdf7dc", dark: "#0f8a3c", deep: "#064d20", label: "Jade" },
  YELLOW: { main: "#ffc21a", light: "#fff2c2", dark: "#d18a00", deep: "#7a4b00", label: "Amber" },
  BLUE: { main: "#2f80ff", light: "#d4e5ff", dark: "#1450c8", deep: "#0a2a70", label: "Sapphire" },
};

export const ACCENT = "#1CBABA"; // GameZone teal
export const GOLD = { light: "#fff3b0", main: "#ffcf3d", dark: "#c98a00", deep: "#7a4a00" };

/** Points of a five-pointed star, for SVG polygons. */
export function starPoints(cx: number, cy: number, r: number, inner = 0.45): string {
  const pts: string[] = [];
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 ? r * inner : r;
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    pts.push(`${(cx + rad * Math.cos(a)).toFixed(3)},${(cy + rad * Math.sin(a)).toFixed(3)}`);
  }
  return pts.join(" ");
}
