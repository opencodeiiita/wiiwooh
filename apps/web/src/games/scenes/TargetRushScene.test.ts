import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("phaser", () => {
  class MockScene {
    registry = new Map<string, unknown>();
    scale = { width: 1280, height: 720, on: vi.fn(), off: vi.fn() };
    events = { once: vi.fn(), on: vi.fn(), off: vi.fn() };
    textures = { exists: vi.fn(() => false) };
    cache = { audio: { exists: vi.fn(() => false) } };
    load = { image: vi.fn(), audio: vi.fn() };
    sound = { play: vi.fn() };
    cameras = { main: { shake: vi.fn(), flash: vi.fn() } };
    tweens = {
      add: vi.fn(),
      killTweensOf: vi.fn(),
      killAll: vi.fn(),
    };
    time = {
      addEvent: vi.fn(),
      delayedCall: vi.fn(),
    };
    add = {
      image: vi.fn(),
      text: vi.fn(),
      graphics: vi.fn(),
      ellipse: vi.fn(),
      circle: vi.fn(),
      container: vi.fn(),
    };
    sceneKey?: string;
    constructor(key?: string) {
      this.sceneKey = key;
    }
  }

  return {
    default: {
      Scene: MockScene,
      Scenes: {
        Events: {
          SHUTDOWN: "shutdown",
          DESTROY: "destroy",
        },
      },
    },
  };
});

import { inputAdapter } from "../systems/InputAdapter";
import type { ScenePlayer, SceneScore } from "../types";
import {
  BONUS_BULLSEYE_SCORE,
  BONUS_SCORE,
  NORMAL_BULLSEYE_SCORE,
  NORMAL_SCORE,
  PENALTY_SCORE,
  STREAK_BONUS,
  TARGET_RUSH_ASSETS,
  TargetRushScene,
  buildFinalScores,
  clampScore,
  computeAccuracyPercent,
  computeSafeBounds,
  computeShotScoreDelta,
  formatCountdown,
  formatPlayerStats,
  formatPodiumSubtitle,
  isInsideMockOverlay,
  parseHexColor,
  resolveShotHit,
  rollTargetKind,
  toScreenPoint,
  type HitCandidate,
} from "./TargetRushScene";

function makeDisplayObj() {
  const obj = {
    x: 0,
    y: 0,
    alpha: 1,
    visible: true,
    active: true,
    textureKey: "",
    text: "",
    setOrigin: vi.fn(function (this: unknown) { return this; }),
    setDepth: vi.fn(function (this: unknown) { return this; }),
    setScale: vi.fn(function (this: unknown) { return this; }),
    setPosition: vi.fn(function (this: { x: number; y: number }, x: number, y: number) {
      this.x = x;
      this.y = y;
      return this;
    }),
    setAlpha: vi.fn(function (this: { alpha: number }, a: number) {
      this.alpha = a;
      return this;
    }),
    setVisible: vi.fn(function (this: { visible: boolean }, v: boolean) {
      this.visible = v;
      return this;
    }),
    setAngle: vi.fn(function (this: unknown) { return this; }),
    setTint: vi.fn(function (this: unknown) { return this; }),
    setStrokeStyle: vi.fn(function (this: unknown) { return this; }),
    setTexture: vi.fn(function (this: { textureKey: string }, k: string) {
      this.textureKey = k;
      return this;
    }),
    setText: vi.fn(function (this: { text: string }, t: string) {
      this.text = t;
      return this;
    }),
    setColor: vi.fn(function (this: unknown) { return this; }),
    add: vi.fn(function (this: unknown) { return this; }),
    clear: vi.fn(function (this: unknown) { return this; }),
    fillStyle: vi.fn(function (this: unknown) { return this; }),
    fillRoundedRect: vi.fn(function (this: unknown) { return this; }),
    lineStyle: vi.fn(function (this: unknown) { return this; }),
    strokeRoundedRect: vi.fn(function (this: unknown) { return this; }),
    strokeRect: vi.fn(function (this: unknown) { return this; }),
    strokeCircle: vi.fn(function (this: unknown) { return this; }),
    fillCircle: vi.fn(function (this: unknown) { return this; }),
    lineBetween: vi.fn(function (this: unknown) { return this; }),
    beginPath: vi.fn(function (this: unknown) { return this; }),
    arc: vi.fn(function (this: unknown) { return this; }),
    strokePath: vi.fn(function (this: unknown) { return this; }),
    destroy: vi.fn(function (this: { active: boolean }) {
      this.active = false;
    }),
  };
  return obj;
}

function createHarnessScene(players: ScenePlayer[], durationMs = 10_000) {
  const onRoundEnd = vi.fn<(scores: SceneScore[]) => void>();
  const scene = new TargetRushScene();

  const timers: Array<{ remove: ReturnType<typeof vi.fn>; callback?: () => void }> = [];
  const shutdownCallbacks: Array<() => void> = [];

  scene.registry.set("players", players);
  scene.registry.set("round", { durationMs, onRoundEnd });

  scene.add.image = vi.fn(() => makeDisplayObj()) as unknown as typeof scene.add.image;
  scene.add.text = vi.fn(() => makeDisplayObj()) as unknown as typeof scene.add.text;
  scene.add.graphics = vi.fn(() => makeDisplayObj()) as unknown as typeof scene.add.graphics;
  scene.add.ellipse = vi.fn(() => makeDisplayObj()) as unknown as typeof scene.add.ellipse;
  scene.add.circle = vi.fn(() => makeDisplayObj()) as unknown as typeof scene.add.circle;
  scene.add.container = vi.fn(() => makeDisplayObj()) as unknown as typeof scene.add.container;

  scene.time.addEvent = vi.fn((cfg: { callback?: () => void }) => {
    const t = { remove: vi.fn(), callback: cfg.callback };
    timers.push(t);
    return t;
  }) as unknown as typeof scene.time.addEvent;

  scene.time.delayedCall = vi.fn((_delay: number, cb: () => void) => {
    const t = { remove: vi.fn(), callback: cb };
    timers.push(t);
    return t;
  }) as unknown as typeof scene.time.delayedCall;

  scene.events.once = vi.fn((ev: string, fn: () => void, ctx?: unknown) => {
    if (ev === "shutdown") {
      shutdownCallbacks.push(() => fn.call(ctx));
    }
  }) as unknown as typeof scene.events.once;

  return { scene, onRoundEnd, timers, shutdownCallbacks };
}

describe("TargetRushScene pure helpers", () => {
  it("clamps integer scores safely to [0, 100000]", () => {
    expect(clampScore(-45)).toBe(0);
    expect(clampScore(24.6)).toBe(25);
    expect(clampScore(150_000)).toBe(100_000);
    expect(clampScore(Number.NaN)).toBe(0);
  });

  it("parses valid hex player colors and falls back safely", () => {
    expect(parseHexColor("#38bdf8")).toBe(0x38bdf8);
    expect(parseHexColor("f97316")).toBe(0xf97316);
    expect(parseHexColor("bad", 0x123456)).toBe(0x123456);
  });

  it("maps normalized [-1, 1] pointer coordinates to screen bounds and rejects NaN", () => {
    expect(toScreenPoint(-1, -1, 1280, 720)).toEqual({ x: 0, y: 0 });
    expect(toScreenPoint(0, 0, 1280, 720)).toEqual({ x: 640, y: 360 });
    expect(toScreenPoint(1, 1, 1280, 720)).toEqual({ x: 1280, y: 720 });
    expect(toScreenPoint(3, -5, 1000, 500)).toEqual({ x: 1000, y: 0 });
    expect(toScreenPoint(Number.NaN, 0, 1280, 720)).toBeNull();
  });

  it("computes safe full-screen spawn bounds and excludes the top-left mock overlay", () => {
    const b = computeSafeBounds(1280, 720);
    expect(b.maxX).toBeGreaterThan(b.minX + 600);
    expect(b.maxY).toBeGreaterThan(b.minY + 300);
    expect(isInsideMockOverlay(120, 120, b)).toBe(true);
    expect(isInsideMockOverlay(500, 120, b)).toBe(false);
    expect(isInsideMockOverlay(120, 320, b)).toBe(false);
  });

  it("resolves topmost unresolved target and detects inner bullseye precision", () => {
    const targets: HitCandidate[] = [
      { id: 1, kind: "normal", x: 400, y: 300, radius: 50, depth: 20, resolved: false },
      { id: 2, kind: "bonus", x: 410, y: 300, radius: 44, depth: 21, resolved: false },
      { id: 3, kind: "normal", x: 400, y: 300, radius: 50, depth: 25, resolved: true },
    ];
    const hit = resolveShotHit(targets, 412, 300);
    expect(hit?.target.id).toBe(2);
    expect(hit?.bullseye).toBe(true);

    const outerHit = resolveShotHit([targets[0]], 440, 300);
    expect(outerHit?.target.id).toBe(1);
    expect(outerHit?.bullseye).toBe(false);

    expect(resolveShotHit(targets, 900, 500)).toBeNull();
  });

  it("scores normal, bullseye, bonus, streak, and penalty shots distinctly", () => {
    const normal = computeShotScoreDelta("normal", false, 0);
    expect(normal.delta).toBe(NORMAL_SCORE);
    expect(normal.nextStreak).toBe(1);

    const bullseye = computeShotScoreDelta("normal", true, 1);
    expect(bullseye.delta).toBe(NORMAL_BULLSEYE_SCORE);
    expect(bullseye.nextStreak).toBe(2);

    const streakNormal = computeShotScoreDelta("normal", false, 2);
    expect(streakNormal.delta).toBe(NORMAL_SCORE + STREAK_BONUS);
    expect(streakNormal.streakBonus).toBe(STREAK_BONUS);
    expect(streakNormal.nextStreak).toBe(3);

    const bonusBullseye = computeShotScoreDelta("bonus", true, 0);
    expect(bonusBullseye.delta).toBe(BONUS_BULLSEYE_SCORE);

    const bonusOuter = computeShotScoreDelta("bonus", false, 0);
    expect(bonusOuter.delta).toBe(BONUS_SCORE);

    const penalty = computeShotScoreDelta("penalty", true, 4);
    expect(penalty.delta).toBe(PENALTY_SCORE);
    expect(penalty.nextStreak).toBe(0);
  });

  it("rolls target kinds across bonus, penalty, and normal bands", () => {
    expect(rollTargetKind(0.05, false)).toBe("bonus");
    expect(rollTargetKind(0.25, false)).toBe("penalty");
    expect(rollTargetKind(0.75, false)).toBe("normal");
    expect(rollTargetKind(0.24, true)).toBe("bonus");
  });

  it("formats countdown, tie-aware podium subtitles, and clamped integer final scores", () => {
    expect(formatCountdown(9450)).toBe("9.4s");
    expect(formatCountdown(-50)).toBe("0.0s");
    const players: ScenePlayer[] = [
      { id: "p1", name: "P1", color: "#38bdf8" },
      { id: "p2", name: "P2", color: "#f97316" },
    ];
    const map = new Map<string, number>([
      ["p1", 85.4],
      ["p2", -20],
    ]);
    expect(buildFinalScores(players, map)).toEqual([
      { playerId: "p1", score: 85 },
      { playerId: "p2", score: 0 },
    ]);
    expect(formatPodiumSubtitle([{ score: 0, player: players[0] }, { score: 0, player: players[1] }])).toBe("All tied at 0 pts!");
    expect(formatPodiumSubtitle([{ score: 45, player: players[0] }, { score: 45, player: players[1] }])).toBe("Tie at 45 pts!");
    expect(formatPodiumSubtitle([{ score: 90, player: players[1] }, { score: 30, player: players[0] }])).toBe("P2 wins with 90 pts!");
  });

  it("computes per-player accuracy percentages and formats podium stat summaries", () => {
    expect(computeAccuracyPercent(0, 0)).toBe(0);
    expect(computeAccuracyPercent(3, 4)).toBe(75);
    expect(computeAccuracyPercent(5, 3)).toBe(100);
    expect(formatPlayerStats(0, 0, 0)).toBe("—");
    expect(formatPlayerStats(3, 4, 0)).toBe("75% acc");
    expect(formatPlayerStats(4, 5, 2)).toBe("80% acc · 2◎");
  });
});

describe("TargetRushScene lifecycle & 4-player gameplay", () => {
  const fourPlayers: ScenePlayer[] = [
    { id: "p1", name: "P1", color: "#38bdf8" },
    { id: "p2", name: "P2", color: "#f97316" },
    { id: "p3", name: "P3", color: "#22c55e" },
    { id: "p4", name: "P4", color: "#ec4899" },
  ];

  beforeEach(() => {
    inputAdapter.reset();
  });

  it("preloads background, all 10 gameplay sprites, and all 6 audio files without loading crosshair-p* files", () => {
    const { scene } = createHarnessScene(fourPlayers);
    scene.preload();

    const loadedImages = (scene.load.image as ReturnType<typeof vi.fn>).mock.calls;
    const loadedAudio = (scene.load.audio as ReturnType<typeof vi.fn>).mock.calls;

    expect(loadedImages.length).toBe(1 + Object.keys(TARGET_RUSH_ASSETS.sprites).length);
    expect(loadedAudio.length).toBe(Object.keys(TARGET_RUSH_ASSETS.audio).length);
    for (const [, path] of loadedImages) {
      expect(String(path)).not.toContain("crosshair-p");
    }
  });

  it("scores 4 players independently across normal, bonus, and penalty targets and blocks double hits", () => {
    const { scene, onRoundEnd, timers } = createHarnessScene(fourPlayers, 10_000);
    scene.init();
    scene.create();

    const internal = scene as unknown as {
      activeTargets: Array<{
        id: number;
        kind: "normal" | "bonus" | "penalty";
        x: number;
        y: number;
        radius: number;
        depth: number;
        resolved: boolean;
      }>;
      scores: Map<string, number>;
    };

    // Place deterministic targets at known screen coordinates
    const targets = internal.activeTargets;
    expect(targets.length).toBeGreaterThanOrEqual(3);
    targets[0].kind = "normal";
    targets[0].x = 320;
    targets[0].y = 260;
    targets[0].radius = 55;
    targets[0].resolved = false;

    targets[1].kind = "bonus";
    targets[1].x = 640;
    targets[1].y = 360;
    targets[1].radius = 50;
    targets[1].resolved = false;

    targets[2].kind = "penalty";
    targets[2].x = 960;
    targets[2].y = 360;
    targets[2].radius = 50;
    targets[2].resolved = false;

    // P1 hits normal bullseye (+15)
    inputAdapter.pushAction({ playerId: "p1", kind: "fire", x: (320 / 1280) * 2 - 1, y: (260 / 720) * 2 - 1, seq: 1 });
    // P3 tries to shoot the exact same already-hit target -> ignored
    inputAdapter.pushAction({ playerId: "p3", kind: "fire", x: (320 / 1280) * 2 - 1, y: (260 / 720) * 2 - 1, seq: 1 });
    // P2 hits bonus bullseye (+35)
    inputAdapter.pushAction({ playerId: "p2", kind: "fire", x: 0, y: 0, seq: 1 });
    // P4 hits penalty (-15 -> clamped to 0)
    inputAdapter.pushAction({ playerId: "p4", kind: "fire", x: (960 / 1280) * 2 - 1, y: 0, seq: 1 });

    scene.update(16, 16);

    expect(internal.scores.get("p1")).toBe(NORMAL_BULLSEYE_SCORE);
    expect(internal.scores.get("p2")).toBe(BONUS_BULLSEYE_SCORE);
    expect(internal.scores.get("p3")).toBe(0);
    expect(internal.scores.get("p4")).toBe(0);

    // P1 misses an empty corner -> resets P1's active streak to 0 and tracks accuracy stats
    const internalStats = scene as unknown as {
      streaks: Map<string, number>;
      shotsFired: Map<string, number>;
      shotsHit: Map<string, number>;
      bullseyes: Map<string, number>;
    };
    expect(internalStats.streaks.get("p1")).toBe(1);
    inputAdapter.pushAction({ playerId: "p1", kind: "fire", x: -0.95, y: 0.95, seq: 2 });
    scene.update(32, 16);
    expect(internalStats.streaks.get("p1")).toBe(0);
    expect(internalStats.shotsFired.get("p1")).toBe(2);
    expect(internalStats.shotsHit.get("p1")).toBe(1);
    expect(internalStats.bullseyes.get("p1")).toBe(1);
    expect(internalStats.shotsHit.get("p4")).toBe(0);

    // Trigger round end via the scheduled roundTimer (timers[1]) AND subsequent updates -> must fire once
    const roundTimer = timers[1];
    roundTimer.callback?.();
    roundTimer.callback?.();
    scene.update(10_100, 50);

    expect(onRoundEnd).toHaveBeenCalledTimes(1);
    expect(onRoundEnd).toHaveBeenCalledWith([
      { playerId: "p1", score: NORMAL_BULLSEYE_SCORE },
      { playerId: "p2", score: BONUS_BULLSEYE_SCORE },
      { playerId: "p3", score: 0 },
      { playerId: "p4", score: 0 },
    ]);
  });

  it("swaps expired targets to their -miss texture and handles canvas resize cleanly", () => {
    const { scene } = createHarnessScene(fourPlayers, 10_000);
    scene.init();
    scene.create();

    const internal = scene as unknown as {
      activeTargets: Array<{
        kind: "normal" | "bonus" | "penalty";
        spawnedAt: number;
        lifetimeMs: number;
        resolved: boolean;
        sprite: { textureKey: string };
      }>;
    };
    const t = internal.activeTargets[0];
    t.kind = "normal";
    t.lifetimeMs = 40;
    t.spawnedAt = 0;

    scene.update(60, 60);
    expect(t.resolved).toBe(true);
    expect(t.sprite.textureKey).toBe(TARGET_RUSH_ASSETS.sprites.normalMiss.key);

    // Resize listener should reposition HUD and background without throwing
    const resizeCall = (scene.scale.on as ReturnType<typeof vi.fn>).mock.calls.find(
      (c: unknown[]) => c[0] === "resize",
    );
    expect(resizeCall).toBeDefined();
    const mutableScale = scene.scale as unknown as { width: number; height: number };
    mutableScale.width = 1600;
    mutableScale.height = 900;
    expect(() => (resizeCall?.[1] as () => void)()).not.toThrow();
  });

  it("renders per-player reticles and cleans up timers, listeners, and tweens on SHUTDOWN", () => {
    const { scene, timers, shutdownCallbacks } = createHarnessScene(fourPlayers, 10_000);
    scene.init();
    scene.create();

    inputAdapter.pushPointer({ playerId: "p1", x: 0.25, y: -0.25 });
    scene.update(16, 16);

    expect(shutdownCallbacks.length).toBeGreaterThanOrEqual(1);
    shutdownCallbacks[0]();

    for (const t of timers) {
      expect(t.remove).toHaveBeenCalled();
    }
    expect(scene.scale.off).toHaveBeenCalledWith("resize", expect.any(Function));
    expect(scene.tweens.killAll).toHaveBeenCalled();

    // Verify clean restart works after shutdown
    scene.init();
    scene.create();
    expect(scene.time.addEvent).toHaveBeenCalledTimes(2);
  });
});
