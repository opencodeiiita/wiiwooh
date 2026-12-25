import { describe, expect, it, vi } from "vitest";

vi.mock("phaser", () => ({
  default: {
    Scene: class {},
    Scale: { Events: { RESIZE: "resize" } },
    Scenes: { Events: { SHUTDOWN: "shutdown", DESTROY: "destroy" } },
    Display: { Color: { HexStringToColor: () => ({ color: 0xffffff }) } },
    Math: { Between: (a: number) => a, FloatBetween: (a: number) => a, Linear: (a: number) => a },
  },
}));

import {
  clampScore,
  formatTimer,
  normalizedToScreen,
  pickHitTargetIndex,
  rollTargetKind,
  TARGET_CONFIG,
} from "./TargetRushScene";

describe("TargetRushScene helpers", () => {
  it("converts normalized pointer coordinates (-1..1) to screen pixels", () => {
    expect(normalizedToScreen(-1, -1, 800, 600)).toEqual({ x: 0, y: 0 });
    expect(normalizedToScreen(0, 0, 800, 600)).toEqual({ x: 400, y: 300 });
    expect(normalizedToScreen(1, 1, 800, 600)).toEqual({ x: 800, y: 600 });
  });

  it("picks the top-most unresolved target within hit radius", () => {
    const targets = [
      { x: 100, y: 100, radius: 40, resolved: false },
      { x: 105, y: 100, radius: 40, resolved: false },
      { x: 105, y: 100, radius: 40, resolved: true },
    ];
    expect(pickHitTargetIndex(targets, 102, 100)).toBe(1);
    expect(pickHitTargetIndex(targets, 300, 300)).toBe(-1);
  });

  it("assigns distinct scores for normal, bonus, and penalty targets", () => {
    expect(TARGET_CONFIG.normal.points).toBeGreaterThan(0);
    expect(TARGET_CONFIG.bonus.points).toBeGreaterThan(TARGET_CONFIG.normal.points);
    expect(TARGET_CONFIG.penalty.points).toBeLessThan(0);
  });

  it("rolls target kinds across normal, bonus, and penalty bands", () => {
    expect(rollTargetKind(0.1)).toBe("normal");
    expect(rollTargetKind(0.65)).toBe("bonus");
    expect(rollTargetKind(0.9)).toBe("penalty");
  });

  it("clamps integer scores and formats countdown timer", () => {
    expect(clampScore(24.7)).toBe(25);
    expect(clampScore(200_000)).toBe(100_000);
    expect(clampScore(-200_000)).toBe(-100_000);
    expect(formatTimer(10_000)).toBe("0:10");
    expect(formatTimer(4_230)).toBe("4.2s");
  });
});
