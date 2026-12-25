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
  computeFruitSlashScore,
  formatTimer,
  segmentCircleDistance,
  swingSegment,
} from "./FruitSlashScene";

describe("FruitSlashScene helpers", () => {
  it("computes segment-to-circle distance accurately", () => {
    expect(segmentCircleDistance(0, 0, 100, 0, 50, 10)).toBeCloseTo(10);
    expect(segmentCircleDistance(0, 0, 100, 0, 130, 0)).toBeCloseTo(30);
    expect(segmentCircleDistance(10, 10, 10, 10, 13, 14)).toBeCloseTo(5);
  });

  it("scales swing segment length with strength along the given angle", () => {
    const weak = swingSegment(0, 0, 0, 0);
    const strong = swingSegment(0, 0, 0, 1);
    expect(strong.x2 - strong.x1).toBeGreaterThan(weak.x2 - weak.x1);
    expect(strong.y1).toBeCloseTo(0);
    expect(strong.y2).toBeCloseTo(0);
  });

  it("scores fruit, multi-fruit combos, and bomb penalties", () => {
    expect(computeFruitSlashScore(1, 0)).toBe(10);
    expect(computeFruitSlashScore(2, 0)).toBe(25); // 20 + 5 combo
    expect(computeFruitSlashScore(3, 0)).toBe(40); // 30 + 10 combo
    expect(computeFruitSlashScore(0, 1)).toBe(-25);
    expect(computeFruitSlashScore(1, 1)).toBe(-15);
  });

  it("clamps integer scores to the shared GameResult contract bounds", () => {
    expect(clampScore(12.6)).toBe(13);
    expect(clampScore(150_000)).toBe(100_000);
    expect(clampScore(-150_000)).toBe(-100_000);
  });

  it("formats countdown timer clearly above and below 10 seconds", () => {
    expect(formatTimer(60_000)).toBe("1:00");
    expect(formatTimer(10_500)).toBe("0:11");
    expect(formatTimer(9_400)).toBe("9.4s");
    expect(formatTimer(-500)).toBe("0.0s");
  });
});
