import { describe, expect, it, vi } from "vitest";

vi.mock("phaser", () => {
  class MockScene {
    scale = { width: 1280, height: 720, on: vi.fn(), off: vi.fn() };
    registry = new Map<string, unknown>();
    events = { once: vi.fn() };
    tweens = { add: vi.fn(), killAll: vi.fn() };
    cameras = { main: { shake: vi.fn() } };
    sound = { locked: false, play: vi.fn() };
    cache = { audio: { exists: vi.fn(() => false) } };
    textures = { exists: vi.fn(() => false) };
    load = { image: vi.fn(), audio: vi.fn() };
    add = {
      image: vi.fn(() => ({
        setDepth: vi.fn().mockReturnThis(),
        setPosition: vi.fn().mockReturnThis(),
        setScale: vi.fn().mockReturnThis(),
        setDisplaySize: vi.fn().mockReturnThis(),
        setRotation: vi.fn().mockReturnThis(),
        setTint: vi.fn().mockReturnThis(),
        setAlpha: vi.fn().mockReturnThis(),
        destroy: vi.fn(),
        width: 1920,
        height: 1080,
        scaleX: 1,
        scaleY: 1,
        x: 0,
        y: 0,
      })),
      rectangle: vi.fn(() => ({
        setDepth: vi.fn().mockReturnThis(),
        setPosition: vi.fn().mockReturnThis(),
        setSize: vi.fn().mockReturnThis(),
        destroy: vi.fn(),
      })),
      graphics: vi.fn(() => ({
        setDepth: vi.fn().mockReturnThis(),
        clear: vi.fn(),
        fillStyle: vi.fn(),
        lineStyle: vi.fn(),
        fillRoundedRect: vi.fn(),
        strokeRoundedRect: vi.fn(),
        strokeCircle: vi.fn(),
        lineBetween: vi.fn(),
        destroy: vi.fn(),
      })),
      text: vi.fn(() => ({
        setOrigin: vi.fn().mockReturnThis(),
        setDepth: vi.fn().mockReturnThis(),
        setPosition: vi.fn().mockReturnThis(),
        setText: vi.fn().mockReturnThis(),
        setColor: vi.fn().mockReturnThis(),
        destroy: vi.fn(),
      })),
      container: vi.fn(() => ({
        setDepth: vi.fn().mockReturnThis(),
        setPosition: vi.fn().mockReturnThis(),
        add: vi.fn().mockReturnThis(),
        destroy: vi.fn(),
      })),
    };
  }

  return {
    default: {
      Scene: MockScene,
      Scenes: { Events: { SHUTDOWN: "shutdown" } },
      Scale: { Events: { RESIZE: "resize" } },
      Display: {
        Color: {
          HexStringToColor: (hex: string) => ({
            color: Number.parseInt(hex.replace("#", ""), 16) || 0xffffff,
          }),
        },
      },
      Math: {
        Between: (min: number, max: number) => Math.floor((min + max) / 2),
        FloatBetween: (min: number, max: number) => (min + max) / 2,
      },
    },
  };
});

import {
  BOMB_PENALTY,
  FRUIT_POINTS,
  FruitSlashScene,
  applyScoreDelta,
  buildFinalScores,
  computeSwingSegment,
  formatCountdownSeconds,
  resolveSwingHits,
  segmentCircleIntersects,
  toScreenCoords,
  type ActiveTargetState,
} from "./FruitSlashScene";
import { inputAdapter } from "../systems/InputAdapter";

const makeTarget = (overrides: Partial<ActiveTargetState> = {}): ActiveTargetState => ({
  id: 1,
  kind: "fruit",
  fruitType: 1,
  x: 640,
  y: 360,
  vx: 0,
  vy: 0,
  gravity: 500,
  rotation: 0,
  vr: 0,
  radius: 38,
  sliced: false,
  ...overrides,
});

describe("FruitSlashScene pure mechanics", () => {
  it("initializes zero integer scores for 1 to 4 players and handles empty player list", () => {
    const scores = new Map<string, number>();
    const one = buildFinalScores([{ id: "p1", name: "P1", color: "#FB923C" }], scores);
    expect(one).toEqual([{ playerId: "p1", score: 0 }]);

    const four = buildFinalScores(
      [
        { id: "p1", name: "P1", color: "#FB923C" },
        { id: "p2", name: "P2", color: "#38BDF8" },
        { id: "p3", name: "P3", color: "#4ADE80" },
        { id: "p4", name: "P4", color: "#F472B6" },
      ],
      scores,
    );
    expect(four).toHaveLength(4);
    expect(four.every((s) => Number.isInteger(s.score) && s.score === 0)).toBe(true);

    expect(buildFinalScores([], scores)).toEqual([]);
  });

  it("awards fruit points on intersecting swing", () => {
    const scores = new Map<string, number>([["p1", 0]]);
    const fruit = makeTarget({ id: 1, kind: "fruit", x: 640, y: 360, radius: 40 });
    const segment = computeSwingSegment(640, 360, 0, 0.8, 720);

    const hits = resolveSwingHits([fruit], segment, "p1", scores);
    expect(hits).toHaveLength(1);
    expect(hits[0].delta).toBe(FRUIT_POINTS);
    expect(scores.get("p1")).toBe(FRUIT_POINTS);
    expect(fruit.sliced).toBe(true);
  });

  it("applies bomb penalty and clamps score at zero", () => {
    const scores = new Map<string, number>([["p1", 10]]);
    const bomb = makeTarget({ id: 2, kind: "bomb", fruitType: undefined, x: 500, y: 300, radius: 35 });
    const segment = computeSwingSegment(500, 300, Math.PI / 4, 0.8, 720);

    const hits = resolveSwingHits([bomb], segment, "p1", scores);
    expect(hits).toHaveLength(1);
    expect(hits[0].delta).toBe(-BOMB_PENALTY);
    expect(scores.get("p1")).toBe(0);
    expect(bomb.sliced).toBe(true);
  });

  it("uses swing angle meaningfully so perpendicular targets are missed", () => {
    const scores = new Map<string, number>([["p1", 0]]);
    const rightFruit = makeTarget({ id: 1, x: 740, y: 360, radius: 36 });

    const vertical = computeSwingSegment(640, 360, Math.PI / 2, 0.8, 720);
    expect(resolveSwingHits([rightFruit], vertical, "p1", scores)).toHaveLength(0);
    expect(rightFruit.sliced).toBe(false);

    const horizontal = computeSwingSegment(640, 360, 0, 0.8, 720);
    expect(resolveSwingHits([rightFruit], horizontal, "p1", scores)).toHaveLength(1);
    expect(scores.get("p1")).toBe(FRUIT_POINTS);
  });

  it("scales swing reach with strength", () => {
    const weak = computeSwingSegment(500, 500, 0, 0.1, 1000);
    const strong = computeSwingSegment(500, 500, 0, 1.0, 1000);
    expect(strong.x2 - strong.x1).toBeGreaterThan(weak.x2 - weak.x1);
  });

  it("handles multiple objects in one swing and prevents duplicate scoring", () => {
    const scores = new Map<string, number>([
      ["p1", 20],
      ["p2", 0],
    ]);
    const f1 = makeTarget({ id: 1, kind: "fruit", x: 600, y: 360, radius: 38 });
    const f2 = makeTarget({ id: 2, kind: "fruit", x: 690, y: 360, radius: 38 });
    const bomb = makeTarget({ id: 3, kind: "bomb", fruitType: undefined, x: 645, y: 360, radius: 35 });

    const seg = computeSwingSegment(645, 360, 0, 1, 720);
    const p1Hits = resolveSwingHits([f1, f2, bomb], seg, "p1", scores);
    expect(p1Hits).toHaveLength(3);
    expect(scores.get("p1")).toBe(25);

    const p2Hits = resolveSwingHits([f1, f2, bomb], seg, "p2", scores);
    expect(p2Hits).toHaveLength(0);
    expect(scores.get("p2")).toBe(0);
  });

  it("maintains independent integer scores across players", () => {
    const scores = new Map<string, number>();
    const f1 = makeTarget({ id: 1, x: 200, y: 200 });
    const f2 = makeTarget({ id: 2, x: 800, y: 400 });

    resolveSwingHits([f1, f2], computeSwingSegment(200, 200, 0, 0.8, 720), "p1", scores);
    resolveSwingHits([f1, f2], computeSwingSegment(800, 400, 0, 0.8, 720), "p2", scores);

    expect(scores.get("p1")).toBe(FRUIT_POINTS);
    expect(scores.get("p2")).toBe(FRUIT_POINTS);
    expect(applyScoreDelta(10.4, 5.6)).toBe(16);
    expect(applyScoreDelta(5, -50)).toBe(0);
  });

  it("handles invalid pointer coordinates and countdown formatting safely", () => {
    expect(toScreenCoords(-2, 2, 1000, 500)).toEqual({ x: 0, y: 500 });
    expect(toScreenCoords(Number.NaN, Number.POSITIVE_INFINITY, 1000, 500)).toEqual({ x: 500, y: 250 });

    expect(formatCountdownSeconds(10_000)).toBe(10);
    expect(formatCountdownSeconds(1)).toBe(1);
    expect(formatCountdownSeconds(0)).toBe(0);
    expect(formatCountdownSeconds(-500)).toBe(0);
    expect(formatCountdownSeconds(Number.NaN)).toBe(0);

    expect(segmentCircleIntersects(Number.NaN, 0, 10, 0, 5, 0, 20)).toBe(false);
    expect(segmentCircleIntersects(0, 0, 10, 0, 5, 0, -1)).toBe(false);
  });
});

describe("FruitSlashScene lifecycle", () => {
  it("calls endRound exactly once when timer expires and ignores subsequent updates", () => {
    inputAdapter.reset();
    const onRoundEnd = vi.fn();
    const scene = new FruitSlashScene();
    scene.registry.set("players", [
      { id: "p1", name: "P1", color: "#FB923C" },
      { id: "p2", name: "P2", color: "#38BDF8" },
    ]);
    scene.registry.set("round", { durationMs: 1000, onRoundEnd });

    scene.init();
    scene.create();
    scene.update(16, 500);
    expect(onRoundEnd).not.toHaveBeenCalled();

    scene.update(516, 500);
    expect(onRoundEnd).toHaveBeenCalledTimes(1);
    expect(onRoundEnd).toHaveBeenCalledWith([
      { playerId: "p1", score: 0 },
      { playerId: "p2", score: 0 },
    ]);

    // Subsequent updates after round end must not call endRound again
    scene.update(1016, 500);
    expect(onRoundEnd).toHaveBeenCalledTimes(1);
  });

  it("cleans up listeners and tweens on shutdown and supports restart", () => {
    const onRoundEnd = vi.fn();
    const scene = new FruitSlashScene();
    scene.registry.set("players", [{ id: "p1", name: "P1", color: "#FB923C" }]);
    scene.registry.set("round", { durationMs: 500, onRoundEnd });

    scene.init();
    scene.create();

    const shutdownCall = (scene.events.once as ReturnType<typeof vi.fn>).mock.calls.find(
      (c) => c[0] === "shutdown",
    );
    expect(shutdownCall).toBeDefined();
    const shutdownHandler = shutdownCall![1] as () => void;
    shutdownHandler.call(scene);

    expect(scene.scale.off).toHaveBeenCalled();
    expect(scene.tweens.killAll).toHaveBeenCalled();

    // Updating after shutdown should not call endRound
    scene.update(1000, 1000);
    expect(onRoundEnd).not.toHaveBeenCalled();

    // Restarting via init() + create() works cleanly
    scene.init();
    scene.create();
    scene.update(1500, 500);
    expect(onRoundEnd).toHaveBeenCalledTimes(1);
  });
});
