import type { PlayerColor } from "../lib/boardGeometry";

/** Bright, original palette for the 2D board. */
export const PALETTE: Record<PlayerColor, { main: string; light: string; dark: string; label: string }> = {
  RED: { main: "#f43f5e", light: "#ffe1e7", dark: "#be123c", label: "Ruby" },
  GREEN: { main: "#22c55e", light: "#dcfce7", dark: "#15803d", label: "Jade" },
  YELLOW: { main: "#f59e0b", light: "#fef3c7", dark: "#b45309", label: "Amber" },
  BLUE: { main: "#3b82f6", light: "#dbeafe", dark: "#1d4ed8", label: "Sapphire" },
};

export const ACCENT = "#1CBABA"; // GameZone teal
