import { describe, expect, it, vi } from "vitest";

vi.mock("phaser", () => ({
  default: {
    Scene: class {},
    Scenes: { Events: { SHUTDOWN: "shutdown" } },
    Display: { Color: { HexStringToColor: () => ({ color: 0xffffff }) } },
    Math: {
      Clamp: (v: number, min: number, max: number) => Math.max(min, Math.min(max, v)),
      Between: (min: number) => min,
      FloatBetween: (min: number) => min,
    },
  },
}));

import {
  buildFinalScores,
  clampScore,
  computeSlashSegment,
  computeSwingScoreDelta,
  segmentCircleHit,
  toScreenPoint,
} from "./FruitSlashScene";
import type { ScenePlayer } from "../types";

describe("FruitSlashScene helpers", () => {
  it("maps normalized [-1, 1] pointer coordinates to screen bounds", () => {
    expect(toScreenPoint(-1, -1, 1280, 720)).toEqual({ x: 0, y: 0 });
    expect(toScreenPoint(0, 0, 1280, 720)).toEqual({ x: 640, y: 360 });
    expect(toScreenPoint(1, 1, 1280, 720)).toEqual({ x: 1280, y: 720 });
    // Clamps out-of-range inputs safely
    expect(toScreenPoint(2.5, -3, 1000, 500)).toEqual({ x: 1000, y: 0 });
  });

  it("scales slash segment length with strength along the swing angle", () => {
    const weak = computeSlashSegment(500, 400, 0, 0.25, 1);
    const strong = computeSlashSegment(500, 400, 0, 1.0, 1);

    expect(strong.x2 - strong.x1).toBeGreaterThan(weak.x2 - weak.x1);
    expect(weak.y1).toBeCloseTo(400);
    expect(weak.y2).toBeCloseTo(400);

    const vertical = computeSlashSegment(500, 400, Math.PI / 2, 0.8, 1);
    expect(vertical.x1).toBeCloseTo(500);
    expect(vertical.x2).toBeCloseTo(500);
    expect(vertical.y2 - vertical.y1).toBeGreaterThan(0);

    // Clamps extreme strength inputs to [0.25, 1]
    expect(computeSlashSegment(500, 400, 0, -5, 1)).toEqual(weak);
    expect(computeSlashSegment(500, 400, 0, 5, 1)).toEqual(strong);
  });

  it("detects segment-circle intersections accurately across angles", () => {
    // Horizontal slash passing near circle center
    expect(segmentCircleHit(100, 120, 40, 0, 100, 200, 100)).toBe(true);
    // Slash far above circle
    expect(segmentCircleHit(100, 200, 40, 0, 100, 200, 100)).toBe(false);
    // Line extends past segment, circle is past endpoint
    expect(segmentCircleHit(280, 100, 40, 0, 100, 200, 100)).toBe(false);
    // Diagonal slash grazing edge within radius
    expect(segmentCircleHit(150, 150, 50, 100, 120, 220, 240)).toBe(true);
    // Zero-length fallback
    expect(segmentCircleHit(10, 10, 15, 12, 12, 12, 12)).toBe(true);
  });

  it("scores single fruits, multi-fruit combos, and bomb penalties", () => {
    expect(computeSwingScoreDelta(0, 0)).toBe(0);
    expect(computeSwingScoreDelta(1, 0)).toBe(10);
    expect(computeSwingScoreDelta(2, 0)).toBe(25); // 2*10 + 5 combo
    expect(computeSwingScoreDelta(3, 0)).toBe(40); // 3*10 + 10 combo
    expect(computeSwingScoreDelta(0, 1)).toBe(-25);
    expect(computeSwingScoreDelta(1, 1)).toBe(-15);
  });

  it("builds integer clamped final scores for 1 to 4 players", () => {
    const players: ScenePlayer[] = [
      { id: "p1", name: "P1", color: "#7C8CFF" },
      { id: "p2", name: "P2", color: "#F2A65A" },
      { id: "p3", name: "P3", color: "#5AD1A8" },
      { id: "p4", name: "P4", color: "#E86A8E" },
    ];
    const map = new Map<string, number>([
      ["p1", 75.4],
      ["p2", -25],
      ["p3", 250_000],
    ]);

    expect(buildFinalScores(players, map)).toEqual([
      { playerId: "p1", score: 75 },
      { playerId: "p2", score: -25 },
      { playerId: "p3", score: 100_000 },
      { playerId: "p4", score: 0 },
    ]);
    expect(clampScore(-200_000)).toBe(-100_000);
  });
});
