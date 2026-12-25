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
  pickTargetAtPoint,
  pointInCircle,
  scoreForTargetKind,
  toScreenPoint,
} from "./TargetRushScene";
import type { ScenePlayer } from "../types";

describe("TargetRushScene helpers", () => {
  it("maps normalized [-1, 1] aim coordinates to screen bounds", () => {
    expect(toScreenPoint(-1, -1, 1280, 720)).toEqual({ x: 0, y: 0 });
    expect(toScreenPoint(0, 0, 1280, 720)).toEqual({ x: 640, y: 360 });
    expect(toScreenPoint(1, 1, 1280, 720)).toEqual({ x: 1280, y: 720 });
    expect(toScreenPoint(2.5, -3, 1000, 500)).toEqual({ x: 1000, y: 0 });
  });

  it("checks point-in-circle hit geometry including boundary", () => {
    expect(pointInCircle(100, 100, 100, 100, 40)).toBe(true);
    expect(pointInCircle(140, 100, 100, 100, 40)).toBe(true);
    expect(pointInCircle(141, 100, 100, 100, 40)).toBe(false);
    expect(pointInCircle(125, 125, 100, 100, 40)).toBe(true);
  });

  it("picks the topmost unresolved target at a shot point", () => {
    const lower = { id: "low", x: 300, y: 300, radius: 50, depth: 10, resolved: false };
    const upper = { id: "high", x: 315, y: 310, radius: 44, depth: 14, resolved: false };
    const alreadyHit = { id: "done", x: 310, y: 305, radius: 60, depth: 18, resolved: true };

    expect(pickTargetAtPoint([lower, upper, alreadyHit], 310, 305)?.id).toBe("high");
    expect(pickTargetAtPoint([lower, upper, alreadyHit], 270, 290)?.id).toBe("low");
    expect(pickTargetAtPoint([lower, upper, alreadyHit], 500, 500)).toBeNull();
  });

  it("scores normal, bonus, and penalty targets differently", () => {
    expect(scoreForTargetKind("normal")).toBe(10);
    expect(scoreForTargetKind("bonus")).toBe(25);
    expect(scoreForTargetKind("penalty")).toBe(-15);
  });

  it("builds clamped integer final scores for 1 to 4 players", () => {
    const players: ScenePlayer[] = [
      { id: "p1", name: "P1", color: "#7C8CFF" },
      { id: "p2", name: "P2", color: "#F2A65A" },
      { id: "p3", name: "P3", color: "#5AD1A8" },
      { id: "p4", name: "P4", color: "#E86A8E" },
    ];
    const map = new Map<string, number>([
      ["p1", 45.6],
      ["p2", -15],
      ["p3", 250_000],
    ]);

    expect(buildFinalScores(players, map)).toEqual([
      { playerId: "p1", score: 46 },
      { playerId: "p2", score: -15 },
      { playerId: "p3", score: 100_000 },
      { playerId: "p4", score: 0 },
    ]);
    expect(clampScore(-200_000)).toBe(-100_000);
  });
});
