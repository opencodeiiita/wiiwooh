import type { PlayerColor } from "./joinUtils";

export type PlayerSlotMeta = {
  slotNumber: number;
  slotLabel: string;
  hex: string;
  shape: "circle" | "triangle" | "diamond" | "square";
};

export const PLAYER_SLOT_META: Record<PlayerColor, PlayerSlotMeta> = {
  sky: { slotNumber: 1, slotLabel: "PLAYER 01", hex: "#38BDF8", shape: "circle" },
  orange: { slotNumber: 2, slotLabel: "PLAYER 02", hex: "#FB923C", shape: "triangle" },
  green: { slotNumber: 3, slotLabel: "PLAYER 03", hex: "#4ADE80", shape: "diamond" },
  pink: { slotNumber: 4, slotLabel: "PLAYER 04", hex: "#F472B6", shape: "square" },
};

export const ORDERED_PLAYER_SLOTS: readonly PlayerColor[] = ["sky", "orange", "green", "pink"];

export const DEFAULT_SENSITIVITY = 1.0;
export const MIN_SENSITIVITY = 0.5;
export const MAX_SENSITIVITY = 2.0;
export const SENSITIVITY_STEP = 0.1;

export const DEFAULT_DEAD_ZONE = 8;
export const MIN_DEAD_ZONE = 0;
export const MAX_DEAD_ZONE = 20;

export function getPlayerSlotMeta(color: PlayerColor): PlayerSlotMeta {
  return PLAYER_SLOT_META[color];
}

export function clampSensitivity(value: number): number {
  const clamped = Math.min(MAX_SENSITIVITY, Math.max(MIN_SENSITIVITY, value));
  return Math.round(clamped * 10) / 10;
}

export function clampDeadZone(value: number): number {
  const clamped = Math.min(MAX_DEAD_ZONE, Math.max(MIN_DEAD_ZONE, value));
  return Math.round(clamped);
}

export function formatRoomCodeSpaced(roomCode: string): string {
  return roomCode.trim().toUpperCase().split("").join(" ");
}

export function formatRetryBadge(retryCount: number, maxRetries: number): string {
  const safeMax = Math.max(1, Math.floor(maxRetries));
  const safeCurrent = Math.min(safeMax, Math.max(1, Math.floor(retryCount)));
  return `RETRY ${String(safeCurrent).padStart(2, "0")} / ${String(safeMax).padStart(2, "0")}`;
}
