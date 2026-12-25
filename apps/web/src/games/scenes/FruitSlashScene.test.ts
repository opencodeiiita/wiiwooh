import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("phaser", () => {
  class MockScene {
    key: string;
    constructor(config?: string | { key?: string }) {
      this.key = typeof config === "string" ? config : (config?.key ?? "");
    }
  }
  return {
    default: {
      Scene: MockScene,
      Scenes: { Events: { SHUTDOWN: "shutdown", DESTROY: "destroy" } },
    },
  };
});

import Phaser from "phaser";
import { inputAdapter } from "../systems/InputAdapter";
import type { ScenePlayer, SceneScore } from "../types";
import {
  BOMB_PENALTY,
  COMBO_BONUS_PER_EXTRA,
  FruitSlashScene,
  MAX_SCORE,
  MIN_SCORE,
  POINTS_PER_FRUIT,
  POINTS_PER_GOLDEN,
  buildFinalScores,
  clampScore,
  computeLaunchVelocity,
  computeSlashSegment,
  computeSwingScoreDelta,
  formatComboBanner,
  formatCountdown,
  parseHexColor,
  segmentCircleIntersects,
  toScreenPoint,
} from "./FruitSlashScene";

const PLAYERS: ScenePlayer[] = [
  { id: "p1", name: "P1", color: "#7C8CFF" },
  { id: "p2", name: "P2", color: "#F2A65A" },
  { id: "p3", name: "P3", color: "#5AD1A8" },
  { id: "p4", name: "P4", color: "#E86A8E" },
];

type EventHandler = (...args: unknown[]) => void;

function createMockGameObject() {
  const obj = {
    x: 0,
    y: 0,
    width: 160,
    height: 160,
    scaleX: 1,
    scaleY: 1,
    rotation: 0,
    alpha: 1,
    visible: true,
    destroyed: false,
    text: "",
    setOrigin: vi.fn().mockReturnThis(),
    setDepth: vi.fn().mockReturnThis(),
    setScale: vi.fn(function (this: typeof obj, s: number) {
      this.scaleX = s;
      this.scaleY = s;
      return this;
    }),
    setPosition: vi.fn(function (this: typeof obj, x: number, y: number) {
      this.x = x;
      this.y = y;
      return this;
    }),
    setRotation: vi.fn(function (this: typeof obj, r: number) {
      this.rotation = r;
      return this;
    }),
    setTint: vi.fn().mockReturnThis(),
    setAlpha: vi.fn(function (this: typeof obj, a: number) {
      this.alpha = a;
      return this;
    }),
    setVisible: vi.fn(function (this: typeof obj, v: boolean) {
      this.visible = v;
      return this;
    }),
    setSize: vi.fn().mockReturnThis(),
    setText: vi.fn(function (this: typeof obj, t: string) {
      this.text = t;
      return this;
    }),
    setColor: vi.fn().mockReturnThis(),
    clear: vi.fn().mockReturnThis(),
    fillStyle: vi.fn().mockReturnThis(),
    fillRect: vi.fn().mockReturnThis(),
    fillRoundedRect: vi.fn().mockReturnThis(),
    fillCircle: vi.fn().mockReturnThis(),
    fillTriangle: vi.fn().mockReturnThis(),
    lineStyle: vi.fn().mockReturnThis(),
    lineBetween: vi.fn().mockReturnThis(),
    strokeCircle: vi.fn().mockReturnThis(),
    strokeRoundedRect: vi.fn().mockReturnThis(),
    destroy: vi.fn(function (this: typeof obj) {
      this.destroyed = true;
    }),
  };
  return obj;
}

function createHarness(players: ScenePlayer[], durationMs = 5_000) {
  const scene = new FruitSlashScene();
  const onRoundEnd = vi.fn<(scores: SceneScore[]) => void>();
  const registryData = new Map<string, unknown>([
    ["players", players],
    ["round", { durationMs, onRoundEnd }],
  ]);

  const scaleListeners = new Map<string, Set<EventHandler>>();
  const eventListeners = new Map<string, Set<EventHandler>>();

  const emitMap = (map: Map<string, Set<EventHandler>>, event: string) => {
    const handlers = [...(map.get(event) ?? [])];
    for (const h of handlers) h();
  };

  const timeRemoveAll = vi.fn();
  const tweensKillAll = vi.fn();
  const tweensAdd = vi.fn();
  const soundPlay = vi.fn();
  const cameraShake = vi.fn();

  Object.assign(scene as unknown as Record<string, unknown>, {
    registry: {
      get: (key: string) => registryData.get(key),
      set: (key: string, val: unknown) => registryData.set(key, val),
    },
    scale: {
      width: 1280,
      height: 720,
      on: vi.fn((event: string, fn: EventHandler, ctx?: unknown) => {
        const bound = ctx ? fn.bind(ctx) : fn;
        if (!scaleListeners.has(event)) scaleListeners.set(event, new Set());
        scaleListeners.get(event)!.add(bound);
      }),
      off: vi.fn((event: string) => {
        scaleListeners.delete(event);
      }),
    },
    events: {
      once: vi.fn((event: string, fn: EventHandler, ctx?: unknown) => {
        const bound = ctx ? fn.bind(ctx) : fn;
        if (!eventListeners.has(event)) eventListeners.set(event, new Set());
        eventListeners.get(event)!.add(bound);
      }),
    },
    textures: { exists: vi.fn(() => true) },
    cache: { audio: { exists: vi.fn(() => true) } },
    load: { image: vi.fn(), audio: vi.fn() },
    sound: { play: soundPlay },
    cameras: { main: { shake: cameraShake } },
    time: { removeAllEvents: timeRemoveAll },
    tweens: { add: tweensAdd, killAll: tweensKillAll },
    add: {
      image: vi.fn(() => createMockGameObject()),
      graphics: vi.fn(() => createMockGameObject()),
      text: vi.fn(() => createMockGameObject()),
      rectangle: vi.fn(() => createMockGameObject()),
      container: vi.fn(() => createMockGameObject()),
    },
  });

  return {
    scene,
    onRoundEnd,
    scaleListeners,
    timeRemoveAll,
    tweensKillAll,
    soundPlay,
    cameraShake,
    triggerShutdown: () => emitMap(eventListeners, Phaser.Scenes.Events.SHUTDOWN),
  };
}

describe("FruitSlashScene pure helpers", () => {
  it("clamps and rounds scores to integer contract bounds", () => {
    expect(clampScore(42.6)).toBe(43);
    expect(clampScore(-42.4)).toBe(-42);
    expect(clampScore(MAX_SCORE + 500)).toBe(MAX_SCORE);
    expect(clampScore(MIN_SCORE - 500)).toBe(MIN_SCORE);
    expect(clampScore(Number.NaN)).toBe(0);
  });

  it("parses valid hex colors and falls back safely on invalid strings", () => {
    expect(parseHexColor("#7C8CFF")).toBe(0x7c8cff);
    expect(parseHexColor("5AD1A8")).toBe(0x5ad1a8);
    expect(parseHexColor("not-a-color", 0x123456)).toBe(0x123456);
  });

  it("maps normalized [-1, 1] pointer coordinates to screen bounds", () => {
    expect(toScreenPoint(-1, -1, 1280, 720)).toEqual({ x: 0, y: 0 });
    expect(toScreenPoint(0, 0, 1280, 720)).toEqual({ x: 640, y: 360 });
    expect(toScreenPoint(1, 1, 1280, 720)).toEqual({ x: 1280, y: 720 });
    expect(toScreenPoint(5, -5, 1000, 500)).toEqual({ x: 1000, y: 0 });
    expect(toScreenPoint(Number.NaN, Number.POSITIVE_INFINITY, 1000, 500)).toEqual({ x: 500, y: 250 });
  });

  it("scales slash segment length with strength along the swing angle", () => {
    const weak = computeSlashSegment(500, 300, 0, 0.2, 1);
    const strong = computeSlashSegment(500, 300, 0, 1.0, 1);
    expect(weak.y1).toBeCloseTo(300);
    expect(weak.y2).toBeCloseTo(300);
    expect(strong.x2 - strong.x1).toBeGreaterThan(weak.x2 - weak.x1);

    const vertical = computeSlashSegment(500, 300, Math.PI / 2, 0.8, 1);
    expect(vertical.x1).toBeCloseTo(500);
    expect(vertical.x2).toBeCloseTo(500);
    expect(vertical.y2).toBeGreaterThan(vertical.y1);
  });

  it("detects segment-circle intersections accurately across angles and endpoints", () => {
    expect(segmentCircleIntersects(100, 120, 40, 0, 100, 200, 100)).toBe(true);
    expect(segmentCircleIntersects(100, 200, 40, 0, 100, 200, 100)).toBe(false);
    expect(segmentCircleIntersects(260, 100, 40, 0, 100, 200, 100)).toBe(false);
    expect(segmentCircleIntersects(230, 100, 40, 0, 100, 200, 100)).toBe(true);
    // Degenerate zero-length segment
    expect(segmentCircleIntersects(10, 10, 15, 12, 12, 12, 12)).toBe(true);
    expect(segmentCircleIntersects(10, 10, -5, 10, 10, 20, 20)).toBe(false);
  });

  it("scores single fruits, golden fruits, multi-fruit combos, and bomb penalties", () => {
    expect(computeSwingScoreDelta(1, 0)).toBe(POINTS_PER_FRUIT);
    expect(computeSwingScoreDelta(0, 0, 1)).toBe(POINTS_PER_GOLDEN);
    expect(computeSwingScoreDelta(1, 0, 1)).toBe(POINTS_PER_FRUIT + POINTS_PER_GOLDEN + COMBO_BONUS_PER_EXTRA);
    expect(computeSwingScoreDelta(2, 0)).toBe(2 * POINTS_PER_FRUIT + COMBO_BONUS_PER_EXTRA);
    expect(computeSwingScoreDelta(3, 0)).toBe(3 * POINTS_PER_FRUIT + 2 * COMBO_BONUS_PER_EXTRA);
    expect(computeSwingScoreDelta(0, 1)).toBe(-BOMB_PENALTY);
    expect(computeSwingScoreDelta(2, 1)).toBe(2 * POINTS_PER_FRUIT + COMBO_BONUS_PER_EXTRA - BOMB_PENALTY);
  });

  it("computes launch velocity that reaches the target peak cleanly", () => {
    const gravity = 800;
    const { vx, vy, timeToPeak } = computeLaunchVelocity(200, 770, 500, 220, gravity);
    const peakY = 770 + vy * timeToPeak + 0.5 * gravity * timeToPeak * timeToPeak;
    const peakX = 200 + vx * timeToPeak;
    expect(vy).toBeLessThan(0);
    expect(peakY).toBeCloseTo(220, 2);
    expect(peakX).toBeCloseTo(500, 2);
  });

  it("formats countdown cleanly above and below 10 seconds", () => {
    expect(formatCountdown(60_000)).toBe("1:00");
    expect(formatCountdown(12_300)).toBe("0:13");
    expect(formatCountdown(9_500)).toBe("9.5s");
    expect(formatCountdown(4_260)).toBe("4.3s");
    expect(formatCountdown(0)).toBe("0.0s");
    expect(formatCountdown(-500)).toBe("0.0s");
  });

  it("formats combo and golden callouts for single, double, triple, and blitz slices", () => {
    expect(formatComboBanner(1, 10)).toBe("+10");
    expect(formatComboBanner(1, 25, 1)).toBe("GOLDEN +25!");
    expect(formatComboBanner(2, 40, 1)).toBe("GOLDEN 2x +40!");
    expect(formatComboBanner(2, 25)).toBe("2x DOUBLE! +25");
    expect(formatComboBanner(3, 40)).toBe("3x TRIPLE! +40");
    expect(formatComboBanner(4, 55)).toBe("4x BLITZ! +55");
  });

  it("builds integer clamped final scores for 0 to 4 players", () => {
    expect(buildFinalScores([], new Map())).toEqual([]);
    const scores = new Map<string, number>([
      ["p1", 35.4],
      ["p2", -25],
      ["p3", MAX_SCORE + 99],
    ]);
    expect(buildFinalScores(PLAYERS, scores)).toEqual([
      { playerId: "p1", score: 35 },
      { playerId: "p2", score: -25 },
      { playerId: "p3", score: MAX_SCORE },
      { playerId: "p4", score: 0 },
    ]);
  });
});

describe("FruitSlashScene lifecycle and multiplayer rules", () => {
  beforeEach(() => {
    inputAdapter.reset();
  });

  it("tracks independent scores for 4 players, awards combos and golden fruits, penalizes bombs, and prevents double-slicing", () => {
    const harness = createHarness(PLAYERS, 10_000);
    harness.scene.init();
    harness.scene.create();

    // Inject controlled targets directly onto the playfield for deterministic verification.
    const internal = harness.scene as unknown as {
      targets: Array<{
        kind: "fruit" | "golden" | "bomb";
        fruitId: 1 | 2 | 3 | 4 | 5 | null;
        sprite: ReturnType<typeof createMockGameObject>;
        x: number;
        y: number;
        vx: number;
        vy: number;
        spin: number;
        radius: number;
        sliced: boolean;
        phase: number;
      }>;
    };

    internal.targets = [
      { kind: "fruit", fruitId: 1, sprite: createMockGameObject(), x: 640, y: 360, vx: 0, vy: 0, spin: 0, radius: 50, sliced: false, phase: 0 },
      { kind: "fruit", fruitId: 2, sprite: createMockGameObject(), x: 680, y: 360, vx: 0, vy: 0, spin: 0, radius: 50, sliced: false, phase: 0 },
      { kind: "bomb", fruitId: null, sprite: createMockGameObject(), x: 320, y: 360, vx: 0, vy: 0, spin: 0, radius: 45, sliced: false, phase: 0 },
      { kind: "golden", fruitId: 3, sprite: createMockGameObject(), x: 960, y: 360, vx: 0, vy: 0, spin: 0, radius: 50, sliced: false, phase: 0 },
    ];

    // P1 slices 2 fruits in one horizontal swing (combo: 2*10 + 5 = 25).
    inputAdapter.pushPointer({ playerId: "p1", x: 0, y: 0 }); // (640, 360)
    inputAdapter.pushAction({ playerId: "p1", kind: "swing", seq: 1, angle: 0, strength: 0.9 });

    // P4 swings at the exact same spot right after — already sliced, must not double-score!
    inputAdapter.pushPointer({ playerId: "p4", x: 0, y: 0 });
    inputAdapter.pushAction({ playerId: "p4", kind: "swing", seq: 1, angle: 0, strength: 0.9 });

    // P2 hits the bomb (-25).
    inputAdapter.pushPointer({ playerId: "p2", x: -0.5, y: 0 }); // (320, 360)
    inputAdapter.pushAction({ playerId: "p2", kind: "swing", seq: 1, angle: 0, strength: 0.8 });

    // P3 slices 1 golden fruit (+25), plus a fire action that should be ignored.
    inputAdapter.pushPointer({ playerId: "p3", x: 0.5, y: 0 }); // (960, 360)
    inputAdapter.pushAction({ playerId: "p3", kind: "fire", seq: 1, x: 0.5, y: 0 });
    inputAdapter.pushAction({ playerId: "p3", kind: "swing", seq: 2, angle: 0, strength: 0.8 });

    // Unknown player action should be safely ignored.
    inputAdapter.pushAction({ playerId: "ghost", kind: "swing", seq: 1, angle: 0, strength: 1 });

    harness.scene.update(16, 16);

    // Advance until round expires.
    for (let i = 0; i < 120; i++) {
      harness.scene.update(100 * (i + 1), 100);
    }

    expect(harness.onRoundEnd).toHaveBeenCalledTimes(1);
    expect(harness.onRoundEnd).toHaveBeenCalledWith([
      { playerId: "p1", score: 25 },
      { playerId: "p2", score: -25 },
      { playerId: "p3", score: 25 },
      { playerId: "p4", score: 0 },
    ]);
    expect(harness.cameraShake).toHaveBeenCalledTimes(1);
  });

  it("calls endRound exactly once on expiry and ignores later updates or swings", () => {
    const harness = createHarness([PLAYERS[0]], 1_000);
    harness.scene.init();
    harness.scene.create();

    for (let i = 0; i < 15; i++) {
      harness.scene.update(100 * (i + 1), 100);
    }
    expect(harness.onRoundEnd).toHaveBeenCalledTimes(1);

    // Extra swings & updates after round end must not re-fire endRound.
    inputAdapter.pushAction({ playerId: "p1", kind: "swing", seq: 1, angle: 0, strength: 1 });
    harness.scene.update(2_000, 100);
    harness.scene.update(2_100, 100);
    expect(harness.onRoundEnd).toHaveBeenCalledTimes(1);
  });

  it("removes resize listener, timers, and tweens on shutdown and supports clean restart", () => {
    const harness = createHarness(PLAYERS.slice(0, 2), 2_000);
    harness.scene.init();
    harness.scene.create();
    expect(harness.scaleListeners.get("resize")?.size).toBe(1);

    harness.triggerShutdown();
    expect(harness.scaleListeners.has("resize")).toBe(false);
    expect(harness.timeRemoveAll).toHaveBeenCalledTimes(1);
    expect(harness.tweensKillAll).toHaveBeenCalledTimes(1);

    // Restarting the scene cleanly resets roundEnded so endRound fires again on next round.
    harness.scene.init();
    harness.scene.create();
    for (let i = 0; i < 25; i++) {
      harness.scene.update(100 * (i + 1), 100);
    }
    expect(harness.onRoundEnd).toHaveBeenCalledTimes(1);
  });

  it("preloads all fruit, bomb, explosion, trail, background, and audio assets when missing", () => {
    const harness = createHarness(PLAYERS, 5_000);
    (harness.scene as unknown as { textures: { exists: () => boolean }; cache: { audio: { exists: () => boolean } } }).textures.exists = () => false;
    (harness.scene as unknown as { cache: { audio: { exists: () => boolean } } }).cache.audio.exists = () => false;
    const loadImg = (harness.scene as unknown as { load: { image: ReturnType<typeof vi.fn> } }).load.image;
    const loadAudio = (harness.scene as unknown as { load: { audio: ReturnType<typeof vi.fn> } }).load.audio;

    harness.scene.preload();

    // 1 bg + 1 bomb + 1 explosion + 1 slash-trail + 5*(whole + left + right) = 19 images
    expect(loadImg).toHaveBeenCalledTimes(19);
    // slice, bomb, miss, tick, round-end = 5 audio files
    expect(loadAudio).toHaveBeenCalledTimes(5);
  });
});
