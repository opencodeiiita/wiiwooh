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
        setTint: vi.fn().mockReturnThis(),
        setAlpha: vi.fn().mockReturnThis(),
        setTexture: vi.fn().mockReturnThis(),
        destroy: vi.fn(),
        width: 1920,
        height: 1080,
        displayWidth: 100,
        displayHeight: 100,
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
        fillCircle: vi.fn(),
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
  BONUS_POINTS,
  NORMAL_POINTS,
  PENALTY_POINTS,
  TargetRushScene,
  applyScoreDelta,
  buildFinalScores,
  formatCountdownSeconds,
  isValidNormalizedCoord,
  resolveFireHit,
  toScreenCoords,
  type ActiveTargetState,
} from "./TargetRushScene";
import { inputAdapter } from "../systems/InputAdapter";

const makeTarget = (overrides: Partial<ActiveTargetState> = {}): ActiveTargetState => ({
  id: 1,
  category: "normal",
  x: 640,
  y: 360,
  radius: 40,
  remainingMs: 2500,
  maxLifeMs: 2500,
  renderOrder: 1,
  hit: false,
  expired: false,
  ...overrides,
});

describe("TargetRushScene mechanics", () => {
  it("scores normal, bonus, and penalty targets and clamps scores at zero", () => {
    const scores = new Map<string, number>([["p1", 0]]);
    const normal = makeTarget({ id: 1, category: "normal", x: 300, y: 300 });
    const bonus = makeTarget({ id: 2, category: "bonus", x: 500, y: 300 });
    const penalty = makeTarget({ id: 3, category: "penalty", x: 700, y: 300 });

    const r1 = resolveFireHit([normal], 300, 300, "p1", scores);
    expect(r1?.delta).toBe(NORMAL_POINTS);
    expect(scores.get("p1")).toBe(NORMAL_POINTS);

    const r2 = resolveFireHit([bonus], 500, 300, "p1", scores);
    expect(r2?.delta).toBe(BONUS_POINTS);
    expect(scores.get("p1")).toBe(NORMAL_POINTS + BONUS_POINTS);

    const r3 = resolveFireHit([penalty], 700, 300, "p1", scores);
    expect(r3?.delta).toBe(-PENALTY_POINTS);
    expect(scores.get("p1")).toBe(NORMAL_POINTS + BONUS_POINTS - PENALTY_POINTS);

    // Penalty on zero score stays 0 (never negative)
    const p2Scores = new Map<string, number>([["p2", 5]]);
    const penalty2 = makeTarget({ id: 4, category: "penalty", x: 200, y: 200 });
    resolveFireHit([penalty2], 200, 200, "p2", p2Scores);
    expect(p2Scores.get("p2")).toBe(0);
  });

  it("awards points to the firing player independently across multiple players", () => {
    const scores = new Map<string, number>([
      ["p1", 0],
      ["p2", 0],
    ]);
    const t1 = makeTarget({ id: 1, x: 200, y: 200 });
    const t2 = makeTarget({ id: 2, x: 900, y: 400, category: "bonus" });

    resolveFireHit([t1, t2], 200, 200, "p1", scores);
    resolveFireHit([t1, t2], 900, 400, "p2", scores);

    expect(scores.get("p1")).toBe(NORMAL_POINTS);
    expect(scores.get("p2")).toBe(BONUS_POINTS);
  });

  it("converts normalized pointer coordinates and handles invalid coordinates safely", () => {
    expect(toScreenCoords(-1, -1, 1280, 720)).toEqual({ x: 0, y: 0 });
    expect(toScreenCoords(0, 0, 1280, 720)).toEqual({ x: 640, y: 360 });
    expect(toScreenCoords(1, 1, 1280, 720)).toEqual({ x: 1280, y: 720 });
    expect(toScreenCoords(-2, 2, 1000, 500)).toEqual({ x: 0, y: 500 });

    expect(isValidNormalizedCoord(0.5, -0.5)).toBe(true);
    expect(isValidNormalizedCoord(Number.NaN, 0)).toBe(false);
    expect(isValidNormalizedCoord(0, Number.POSITIVE_INFINITY)).toBe(false);

    const scores = new Map<string, number>([["p1", 0]]);
    const target = makeTarget({ x: 640, y: 360 });
    expect(resolveFireHit([target], Number.NaN, 360, "p1", scores)).toBeNull();
    expect(resolveFireHit([target], 100, 100, "p1", scores)).toBeNull();
    expect(scores.get("p1")).toBe(0);
  });

  it("prevents a target from being scored twice and prefers topmost overlapping target", () => {
    const scores = new Map<string, number>([
      ["p1", 0],
      ["p2", 0],
    ]);
    const bottom = makeTarget({ id: 1, category: "normal", x: 640, y: 360, renderOrder: 1 });
    const top = makeTarget({ id: 2, category: "bonus", x: 645, y: 360, renderOrder: 5 });

    // First shot hits topmost overlapping target
    const first = resolveFireHit([bottom, top], 642, 360, "p1", scores);
    expect(first?.target.id).toBe(2);
    expect(scores.get("p1")).toBe(BONUS_POINTS);
    expect(top.hit).toBe(true);
    expect(bottom.hit).toBe(false);

    // Second shot at same spot hits the remaining underlying target once
    const second = resolveFireHit([bottom, top], 642, 360, "p2", scores);
    expect(second?.target.id).toBe(1);
    expect(scores.get("p2")).toBe(NORMAL_POINTS);

    // Third shot at same spot hits nothing
    expect(resolveFireHit([bottom, top], 642, 360, "p1", scores)).toBeNull();
  });

  it("guarantees integer final scores and non-negative countdown formatting", () => {
    expect(applyScoreDelta(10.6, 4.4)).toBe(15);
    expect(formatCountdownSeconds(10_000)).toBe(10);
    expect(formatCountdownSeconds(1)).toBe(1);
    expect(formatCountdownSeconds(0)).toBe(0);
    expect(formatCountdownSeconds(-200)).toBe(0);

    const scores = new Map<string, number>([
      ["p1", 25.4],
      ["p2", -10],
    ]);
    const final = buildFinalScores(
      [
        { id: "p1", name: "P1", color: "#FB923C" },
        { id: "p2", name: "P2", color: "#38BDF8" },
      ],
      scores,
    );
    expect(final).toEqual([
      { playerId: "p1", score: 25 },
      { playerId: "p2", score: 0 },
    ]);
    expect(final.every((s) => Number.isInteger(s.score))).toBe(true);
  });
});

describe("TargetRushScene lifecycle", () => {
  it("processes fire actions via InputAdapter and calls endRound exactly once on expiration", () => {
    inputAdapter.reset();
    const onRoundEnd = vi.fn();
    const scene = new TargetRushScene();
    scene.registry.set("players", [
      { id: "p1", name: "P1", color: "#FB923C" },
      { id: "p2", name: "P2", color: "#38BDF8" },
    ]);
    scene.registry.set("round", { durationMs: 1000, onRoundEnd });

    scene.init();
    scene.create();

    // Advance slightly so a target spawns, then fire at empty space (miss)
    scene.update(16, 200);
    inputAdapter.pushAction({ playerId: "p1", kind: "fire", seq: 1, x: -0.99, y: -0.99 });
    scene.update(216, 100);
    expect(onRoundEnd).not.toHaveBeenCalled();

    // Expire timer
    scene.update(1016, 800);
    expect(onRoundEnd).toHaveBeenCalledTimes(1);
    const result = onRoundEnd.mock.calls[0][0];
    expect(result).toHaveLength(2);
    expect(result.every((r: { score: number }) => Number.isInteger(r.score) && r.score >= 0)).toBe(true);

    // Further updates do not re-trigger endRound
    scene.update(1500, 500);
    expect(onRoundEnd).toHaveBeenCalledTimes(1);
  });

  it("cleans up listeners and tweens on shutdown and supports repeated restarts", () => {
    inputAdapter.reset();
    const onRoundEnd = vi.fn();
    const scene = new TargetRushScene();
    scene.registry.set("players", [{ id: "p1", name: "P1", color: "#FB923C" }]);
    scene.registry.set("round", { durationMs: 500, onRoundEnd });

    scene.init();
    scene.create();

    const shutdownCall = (scene.events.once as ReturnType<typeof vi.fn>).mock.calls.find(
      (c) => c[0] === "shutdown",
    );
    expect(shutdownCall).toBeDefined();
    (shutdownCall![1] as () => void).call(scene);

    expect(scene.scale.off).toHaveBeenCalled();
    expect(scene.tweens.killAll).toHaveBeenCalled();

    // Update after shutdown must not call endRound
    scene.update(1000, 1000);
    expect(onRoundEnd).not.toHaveBeenCalled();

    // Restart scene cleanly
    scene.init();
    scene.create();
    scene.update(1500, 500);
    expect(onRoundEnd).toHaveBeenCalledTimes(1);
  });
});
