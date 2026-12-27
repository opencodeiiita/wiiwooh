import { describe, expect, it, vi } from "vitest";

// Phaser needs a real canvas, so the scene is imported against a tiny stub.
// These tests only exercise the pure helpers in the scene file, which never
// touch a Phaser instance.
vi.mock("phaser", () => {
  class StubScene {
    key: string;

    constructor(key: string) {
      this.key = key;
    }
  }

  return {
    default: {
      Scene: StubScene,
      Display: { Color: { HexStringToColor: () => ({ color: 0xffffff }) } },
      Scale: { Events: { RESIZE: "resize" } },
      Scenes: { Events: { SHUTDOWN: "shutdown" } },
    },
  };
});

import {
  POINTS,
  SCORE_MAX,
  SCORE_MIN,
  clampScore,
  findHit,
  formatClock,
  kindForRoll,
  pickWinners,
  toScreen,
  type Hittable,
} from "./TargetRushScene";

const target = (nx: number, ny: number, size = 0.2, alive = true): Hittable => ({ nx, ny, size, alive });

describe("TargetRushScene scoring table", () => {
  it("rewards bonus targets and subtracts for penalty targets", () => {
    expect(POINTS.normal).toBe(10);
    expect(POINTS.bonus).toBe(30);
    expect(POINTS.bonus).toBeGreaterThan(POINTS.normal);
    expect(POINTS.penalty).toBeLessThan(0);
  });
});

describe("toScreen", () => {
  it("maps pointer space (-1..1) onto the canvas", () => {
    expect(toScreen(-1, -1, 800, 600)).toEqual({ x: 0, y: 0 });
    expect(toScreen(1, 1, 800, 600)).toEqual({ x: 800, y: 600 });
    expect(toScreen(0, 0, 800, 600)).toEqual({ x: 400, y: 300 });
  });

  it("follows a resized canvas", () => {
    expect(toScreen(0.5, -0.5, 1920, 1080)).toEqual({ x: 1440, y: 270 });
  });
});

// A target at (0.5, 0.5) of a 1000x1000 canvas sits at (500, 500) with a
// 100px radius. Pointer space is -1..1, so x = 0 is the centre.
describe("findHit", () => {
  it("returns the target under the shot", () => {
    const only = target(0.5, 0.5);
    expect(findHit([only], 0, 0, 1000, 1000)).toBe(only);
  });

  it("returns undefined when the shot misses everything", () => {
    expect(findHit([target(0.5, 0.5)], 0.9, 0.9, 1000, 1000)).toBeUndefined();
    expect(findHit([], 0, 0, 1000, 1000)).toBeUndefined();
  });

  it("ignores targets that are already dead", () => {
    expect(findHit([target(0.5, 0.5, 0.2, false)], 0, 0, 1000, 1000)).toBeUndefined();
  });

  it("picks the nearest target when two overlap", () => {
    const near = target(0.5, 0.5);
    const far = target(0.55, 0.5);
    expect(findHit([far, near], 0, 0, 1000, 1000)).toBe(near); // shot at 500px
    expect(findHit([far, near], 0.09, 0, 1000, 1000)).toBe(far); // shot at 545px
  });

  it("uses aim assist just outside the rim", () => {
    const only = target(0.5, 0.5);
    expect(findHit([only], -0.19, 0, 1000, 1000, 1)).toBe(only); // 95px away
    expect(findHit([only], -0.21, 0, 1000, 1000, 1)).toBeUndefined(); // 105px away
    expect(findHit([only], -0.21, 0, 1000, 1000)).toBe(only); // aim assist
    expect(findHit([only], -0.5, 0, 1000, 1000)).toBeUndefined(); // well outside
  });

  it("measures distance independently on both axes", () => {
    const only = target(0.5, 0.5);
    // 50px right and 70px down is 86px from the centre: still a hit.
    expect(findHit([only], 0.1, 0.14, 1000, 1000, 1)).toBe(only);
    // 80px right and 120px down is 144px away: a miss.
    expect(findHit([only], 0.16, 0.24, 1000, 1000, 1)).toBeUndefined();
  });
});

describe("clampScore", () => {
  it("keeps scores as whole numbers", () => {
    expect(clampScore(10)).toBe(10);
    expect(clampScore(9.6)).toBe(10);
    expect(clampScore(-14.4)).toBe(-14);
  });

  it("stays inside the range the shared schema allows", () => {
    expect(clampScore(1e9)).toBe(SCORE_MAX);
    expect(clampScore(-1e9)).toBe(SCORE_MIN);
    expect(clampScore(Number.NaN)).toBe(0);
  });
});

describe("kindForRoll", () => {
  it("matches the documented 70/15/15 mix", () => {
    expect(kindForRoll(0)).toBe("normal");
    expect(kindForRoll(0.699)).toBe("normal");
    expect(kindForRoll(0.7)).toBe("bonus");
    expect(kindForRoll(0.849)).toBe("bonus");
    expect(kindForRoll(0.85)).toBe("penalty");
    expect(kindForRoll(1)).toBe("penalty");
  });
});

describe("pickWinners", () => {
  const score = (playerId: string, value: number) => ({ playerId, score: value });

  it("crowns the highest score", () => {
    expect(pickWinners([score("p1", 40), score("p2", 70), score("p3", 10)])).toEqual(["p2"]);
  });

  it("crowns everyone on a tie", () => {
    expect(pickWinners([score("p1", 40), score("p2", 40)])).toEqual(["p1", "p2"]);
  });

  it("still crowns the least negative score", () => {
    expect(pickWinners([score("p1", -15), score("p2", -5)])).toEqual(["p2"]);
  });

  it("has no winner when nobody scored", () => {
    expect(pickWinners([score("p1", 0), score("p2", 0)])).toEqual([]);
    expect(pickWinners([])).toEqual([]);
  });

  it("crowns a lone player who finished below zero", () => {
    expect(pickWinners([score("p1", -10)])).toEqual(["p1"]);
  });
});

describe("formatClock", () => {
  it("rounds up so the last second still reads 0:01", () => {
    expect(formatClock(10_000)).toBe("0:10");
    expect(formatClock(9_001)).toBe("0:10");
    expect(formatClock(1)).toBe("0:01");
    expect(formatClock(0)).toBe("0:00");
    expect(formatClock(-500)).toBe("0:00");
  });

  it("handles minute-long rounds", () => {
    expect(formatClock(60_000)).toBe("1:00");
    expect(formatClock(65_500)).toBe("1:06");
  });
});
