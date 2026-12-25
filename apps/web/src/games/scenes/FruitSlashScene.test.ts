import { GameResult } from "@wiiwooh/shared";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("phaser", () => {
  class StubDisplayObject {
    x = 0;
    y = 0;
    scale = 1;
    alpha = 1;
    visible = true;
    depth = 0;
    rotation = 0;
    tint = 0;
    text = "";
    color = "";
    textureKey = "";
    destroyed = false;

    setDepth(d: number) {
      this.depth = d;
      return this;
    }
    setOrigin() {
      return this;
    }
    setScale(s: number) {
      this.scale = s;
      return this;
    }
    setPosition(x: number, y: number) {
      this.x = x;
      this.y = y;
      return this;
    }
    setRotation(r: number) {
      this.rotation = r;
      return this;
    }
    setTint(t: number) {
      this.tint = t;
      return this;
    }
    setVisible(v: boolean) {
      this.visible = v;
      return this;
    }
    setAlpha(a: number) {
      this.alpha = a;
      return this;
    }
    setText(t: string) {
      this.text = t;
      return this;
    }
    setColor(c: string) {
      this.color = c;
      return this;
    }
    setFontSize() {
      return this;
    }
    clear() {
      return this;
    }
    fillStyle() {
      return this;
    }
    fillRect() {
      return this;
    }
    fillRoundedRect() {
      return this;
    }
    fillCircle() {
      return this;
    }
    fillEllipse() {
      return this;
    }
    lineStyle() {
      return this;
    }
    strokeRoundedRect() {
      return this;
    }
    strokeRect() {
      return this;
    }
    strokeCircle() {
      return this;
    }
    strokePath() {
      return this;
    }
    lineBetween() {
      return this;
    }
    beginPath() {
      return this;
    }
    moveTo() {
      return this;
    }
    lineTo() {
      return this;
    }
    destroy() {
      this.destroyed = true;
    }
  }

  class StubScene {
    registry = new Map<string, unknown>();
    scale = {
      width: 1280,
      height: 720,
      on: vi.fn(),
      off: vi.fn(),
    };
    events = {
      listeners: new Map<string, { cb: () => void; ctx?: unknown }>(),
      once(event: string, cb: () => void, ctx?: unknown) {
        this.listeners.set(event, { cb, ctx });
      },
      emit(event: string) {
        const entry = this.listeners.get(event);
        this.listeners.delete(event);
        entry?.cb.call(entry.ctx);
      },
    };
    textures = {
      keys: new Set<string>(),
      exists(key: string) {
        return this.keys.has(key);
      },
      get() {
        return { getSourceImage: () => ({ width: 1920, height: 1080 }) };
      },
    };
    cache = {
      audio: {
        keys: new Set<string>(),
        exists(key: string) {
          return this.keys.has(key);
        },
      },
    };
    load = {
      images: [] as { key: string; url: string }[],
      audioFiles: [] as { key: string; url: string }[],
      image(key: string, url: string) {
        this.images.push({ key, url });
      },
      audio(key: string, url: string) {
        this.audioFiles.push({ key, url });
      },
    };
    sound = {
      play: vi.fn(),
    };
    cameras = {
      main: { shake: vi.fn() },
    };
    time = {
      removeAllEvents: vi.fn(),
    };
    tweens = {
      add: vi.fn((cfg: { targets?: StubDisplayObject; scale?: number; onComplete?: () => void }) => {
        if (cfg.targets && typeof cfg.scale === "number") {
          cfg.targets.scale = cfg.scale;
        }
        cfg.onComplete?.();
        return {};
      }),
      killAll: vi.fn(),
    };
    add = {
      created: [] as StubDisplayObject[],
      image: (x: number, y: number, key: string) => {
        const obj = new StubDisplayObject().setPosition(x, y);
        obj.textureKey = key;
        this.add.created.push(obj);
        return obj;
      },
      graphics: () => {
        const obj = new StubDisplayObject();
        this.add.created.push(obj);
        return obj;
      },
      text: (x: number, y: number, text: string) => {
        const obj = new StubDisplayObject().setPosition(x, y).setText(text);
        this.add.created.push(obj);
        return obj;
      },
    };
  }

  let sampleStep = 0;

  return {
    default: {
      Scene: StubScene,
      Scenes: { Events: { SHUTDOWN: "shutdown" } },
      Display: {
        Color: {
          HexStringToColor: (hex: string) => ({
            color: Number.parseInt(hex.replace("#", ""), 16) || 0xffffff,
          }),
        },
      },
      Math: {
        Clamp: (v: number, min: number, max: number) => Math.max(min, Math.min(max, v)),
        FloatBetween: (min: number, max: number) => {
          const t = ((sampleStep++ * 29) % 100) / 100;
          return min + t * (max - min);
        },
      },
    },
  };
});

import type { ScenePlayer, SceneScore } from "../types";
import { inputAdapter } from "../systems/InputAdapter";
import {
  APEX_VELOCITY_LIMIT,
  EMPTY_PLATTER,
  FruitSlashScene,
  SCORE_APEX_BONUS,
  SCORE_BOMB_PENALTY,
  SCORE_MAX,
  SCORE_MIN,
  SCORE_NORMAL_FRUIT,
  SCORE_PLATTER_BONUS,
  applyHarvestToPlatter,
  clampStageScore,
  collectRoundScores,
  findWinnerIds,
  formatClockSeconds,
  isApexWindow,
  scoreSliceAction,
  segmentHitsCircle,
  slashEndpoints,
  toStagePoint,
} from "./FruitSlashScene";

const FOUR_PLAYERS: ScenePlayer[] = [
  { id: "p1", name: "P1", color: "#7C8CFF" },
  { id: "p2", name: "P2", color: "#F2A65A" },
  { id: "p3", name: "P3", color: "#5AD1A8" },
  { id: "p4", name: "P4", color: "#E86A8E" },
];

type InternalTarget = {
  kind: "fruit" | "bomb";
  variety: 1 | 2 | 3 | 4 | 5;
  sprite: { destroy: () => void; setPosition: () => void; setRotation: () => void; rotation: number };
  x: number;
  y: number;
  vx: number;
  vy: number;
  spin: number;
  radius: number;
  sliced: boolean;
  enteredArena: boolean;
  phase: number;
};

function setupSceneHarness(players: ScenePlayer[] = FOUR_PLAYERS, durationMs = 10_000) {
  const onRoundEnd = vi.fn();
  const scene = new FruitSlashScene();
  scene.registry.set("players", players);
  scene.registry.set("round", { durationMs, onRoundEnd });
  scene.init();
  scene.create();
  return { scene, onRoundEnd };
}

describe("FruitSlashScene pure helpers", () => {
  it("maps normalized pointer coords to stage pixels with clamping", () => {
    expect(toStagePoint(0, 0, 1280, 720)).toEqual({ x: 640, y: 360 });
    expect(toStagePoint(-2, 2, 1280, 720)).toEqual({ x: 0, y: 720 });
    expect(toStagePoint(1, -1, 1600, 900)).toEqual({ x: 1600, y: 0 });
  });

  it("computes blade slash segment scaled by swing strength and detects circle hits", () => {
    const seg = slashEndpoints(500, 300, 0, 0.8, 1);
    expect(seg.x1).toBeLessThan(500);
    expect(seg.x2).toBeGreaterThan(500);
    expect(segmentHitsCircle(seg, 540, 315, 45)).toBe(true);
    expect(segmentHitsCircle(seg, 540, 500, 45)).toBe(false);
    expect(segmentHitsCircle({ x1: 100, y1: 100, x2: 100, y2: 100 }, 120, 100, 25)).toBe(true);
  });

  it("identifies apex hang-time windows only near arc peak in upper arena", () => {
    expect(isApexWindow(0, 240, 900)).toBe(true);
    expect(isApexWindow(APEX_VELOCITY_LIMIT, 400, 900)).toBe(true);
    expect(isApexWindow(APEX_VELOCITY_LIMIT + 40, 240, 900)).toBe(false);
    expect(isApexWindow(10, 700, 900)).toBe(false);
  });

  it("tracks 5-variety harvest platter completion and resets upon filling all five", () => {
    let platter = EMPTY_PLATTER;
    for (const v of [1, 2, 3, 4, 2] as const) {
      const res = applyHarvestToPlatter(platter, v);
      expect(res.completed).toBe(false);
      platter = res.platter;
    }
    const finalRes = applyHarvestToPlatter(platter, 5);
    expect(finalRes.completed).toBe(true);
    expect(finalRes.platter).toEqual(EMPTY_PLATTER);
  });

  it("scores normal hits, apex hits, completed platters, and bomb penalties accurately", () => {
    expect(
      scoreSliceAction({ regularHits: 1, apexHits: 0, bombHits: 0, platterCompletions: 0 }),
    ).toBe(SCORE_NORMAL_FRUIT);
    expect(
      scoreSliceAction({ regularHits: 0, apexHits: 1, bombHits: 0, platterCompletions: 0 }),
    ).toBe(SCORE_NORMAL_FRUIT + SCORE_APEX_BONUS);
    expect(
      scoreSliceAction({ regularHits: 0, apexHits: 1, bombHits: 0, platterCompletions: 1 }),
    ).toBe(SCORE_NORMAL_FRUIT + SCORE_APEX_BONUS + SCORE_PLATTER_BONUS);
    expect(
      scoreSliceAction({ regularHits: 0, apexHits: 0, bombHits: 1, platterCompletions: 0 }),
    ).toBe(-SCORE_BOMB_PENALTY);
  });

  it("formats countdown seconds, clamps integers, and determines winner IDs", () => {
    expect(formatClockSeconds(9001)).toBe("10s");
    expect(formatClockSeconds(0)).toBe("0s");
    expect(clampStageScore(Number.NaN)).toBe(0);
    expect(clampStageScore(SCORE_MAX + 50)).toBe(SCORE_MAX);
    expect(clampStageScore(SCORE_MIN - 50)).toBe(SCORE_MIN);

    const scoresMap = new Map<string, number>([
      ["p1", 15],
      ["p2", 40.4],
      ["p3", -25],
    ]);
    const collected = collectRoundScores(FOUR_PLAYERS, scoresMap);
    expect(collected).toEqual([
      { playerId: "p1", score: 15 },
      { playerId: "p2", score: 40 },
      { playerId: "p3", score: -25 },
      { playerId: "p4", score: 0 },
    ]);
    expect(findWinnerIds(collected)).toEqual(["p2"]);
    expect(
      GameResult.safeParse({
        results: collected.map((s) => ({ ...s, disconnected: false })),
      }).success,
    ).toBe(true);
  });
});

describe("FruitSlashScene lifecycle", () => {
  beforeEach(() => {
    inputAdapter.reset();
    vi.clearAllMocks();
  });

  it("queues all required fruit-slash image and audio assets cleanly", () => {
    const scene = new FruitSlashScene();
    scene.preload();
    const internal = scene as unknown as {
      load: { images: { key: string; url: string }[]; audioFiles: { key: string; url: string }[] };
    };
    const imgKeys = internal.load.images.map((i) => i.key);
    const sfxKeys = internal.load.audioFiles.map((a) => a.key);

    expect(imgKeys).toContain("fruit-slash-bg");
    expect(imgKeys).toContain("fruit-1");
    expect(imgKeys).toContain("fruit-5-left");
    expect(imgKeys).toContain("fruit-5-right");
    expect(imgKeys).toContain("fruit-bomb");
    expect(imgKeys).toContain("fruit-explosion");
    expect(imgKeys).toContain("fruit-spark");
    expect(sfxKeys).toEqual(["fs-slice", "fs-bomb", "fs-miss", "fs-tick", "fs-round-end"]);
  });

  it("handles 4-player swings, apex hits, 5-fruit platters, bomb penalties, and single-hit locking", () => {
    const { scene, onRoundEnd } = setupSceneHarness(FOUR_PLAYERS, 10_000);
    const internal = scene as unknown as {
      targets: InternalTarget[];
      platters: Map<string, readonly [boolean, boolean, boolean, boolean, boolean]>;
    };

    const mockSprite = () => ({
      destroy: vi.fn(),
      setPosition: vi.fn(),
      setRotation: vi.fn(),
      rotation: 0,
    });

    internal.targets = [
      // Fruit 1 moving fast -> regular +10 for P1
      { kind: "fruit", variety: 1, sprite: mockSprite(), x: 320, y: 260, vx: 0, vy: -350, spin: 0, radius: 48, sliced: false, enteredArena: true, phase: 0 },
      // Fruit 2 hovering near apex in upper stage -> APEX! +15 for P2
      { kind: "fruit", variety: 2, sprite: mockSprite(), x: 640, y: 220, vx: 0, vy: 20, spin: 0, radius: 48, sliced: false, enteredArena: true, phase: 0 },
      // Fruit 5 -> completes P3's 4/5 platter for SALAD +35
      { kind: "fruit", variety: 5, sprite: mockSprite(), x: 960, y: 260, vx: 0, vy: -300, spin: 0, radius: 48, sliced: false, enteredArena: true, phase: 0 },
      // Bomb -> -25 for P4
      { kind: "bomb", variety: 1, sprite: mockSprite(), x: 1020, y: 400, vx: 0, vy: 0, spin: 0, radius: 42, sliced: false, enteredArena: true, phase: 0 },
    ];
    internal.platters.set("p3", [true, true, true, true, false]);

    inputAdapter.pushPointer({ playerId: "p1", x: -0.5, y: 260 / 360 - 1 });
    inputAdapter.pushAction({ playerId: "p1", kind: "swing", seq: 1, angle: 0, strength: 0.9 });
    // P2 swings at the exact same spot as P1 — already sliced in this frame, must not double-score
    inputAdapter.pushPointer({ playerId: "p2", x: -0.5, y: 260 / 360 - 1 });
    inputAdapter.pushAction({ playerId: "p2", kind: "swing", seq: 1, angle: 0, strength: 0.9 });
    scene.update(0, 16);

    // Move P2 to slice apex fruit 2 -> +15
    inputAdapter.pushPointer({ playerId: "p2", x: 0, y: 220 / 360 - 1 });
    inputAdapter.pushAction({ playerId: "p2", kind: "swing", seq: 2, angle: 0.2, strength: 0.9 });

    inputAdapter.pushPointer({ playerId: "p3", x: 0.5, y: 260 / 360 - 1 });
    inputAdapter.pushAction({ playerId: "p3", kind: "swing", seq: 1, angle: -0.2, strength: 0.9 });
    // Non-swing action ignored
    inputAdapter.pushAction({ playerId: "p3", kind: "fire", seq: 2, x: 0.5, y: 0 });

    inputAdapter.pushPointer({ playerId: "p4", x: 1020 / 640 - 1, y: 400 / 360 - 1 });
    inputAdapter.pushAction({ playerId: "p4", kind: "swing", seq: 1, angle: 0, strength: 0.8 });

    scene.update(16, 16);
    for (let t = 50; t <= 10_500; t += 50) {
      scene.update(t, 50);
    }

    expect(onRoundEnd).toHaveBeenCalledTimes(1);
    const result = onRoundEnd.mock.calls[0][0] as SceneScore[];
    expect(result).toEqual([
      { playerId: "p1", score: 10 },
      { playerId: "p2", score: 15 },
      { playerId: "p3", score: 35 },
      { playerId: "p4", score: -25 },
    ]);

    // Subsequent updates cannot trigger endRound twice
    scene.update(10_100, 16);
    expect(onRoundEnd).toHaveBeenCalledTimes(1);
  });

  it("handles resize and performs complete cleanup on SHUTDOWN", () => {
    const { scene } = setupSceneHarness(FOUR_PLAYERS, 5_000);
    const internal = scene as unknown as {
      scale: { width: number; height: number; off: ReturnType<typeof vi.fn> };
      events: { emit: (evt: string) => void };
      time: { removeAllEvents: ReturnType<typeof vi.fn> };
      tweens: { killAll: ReturnType<typeof vi.fn> };
    };

    internal.scale.width = 1600;
    internal.scale.height = 900;
    (scene as unknown as { handleResize: () => void }).handleResize();

    internal.events.emit("shutdown");
    expect(internal.scale.off).toHaveBeenCalled();
    expect(internal.time.removeAllEvents).toHaveBeenCalled();
    expect(internal.tweens.killAll).toHaveBeenCalled();
  });
});
