import { GameResult } from "@wiiwooh/shared";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("phaser", () => {
  class FakeDisplayObject {
    x = 0;
    y = 0;
    scaleX = 1;
    scaleY = 1;
    alpha = 1;
    visible = true;
    depth = 0;
    rotation = 0;
    tint = 0;
    text = "";
    textureKey = "";
    destroyed = false;

    setDepth(d: number) {
      this.depth = d;
      return this;
    }
    setOrigin() {
      return this;
    }
    setScale(sx: number, sy?: number) {
      this.scaleX = sx;
      this.scaleY = sy ?? sx;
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
    setColor() {
      return this;
    }
    setFontSize() {
      return this;
    }
    setTexture(key: string) {
      this.textureKey = key;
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
    fillPath() {
      return this;
    }
    lineStyle() {
      return this;
    }
    strokeRoundedRect() {
      return this;
    }
    strokeCircle() {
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
    closePath() {
      return this;
    }
    destroy() {
      this.destroyed = true;
    }
  }

  class FakeScene {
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
      now: 0,
      timers: [] as { delay: number; loop: boolean; callback: () => void; removed: boolean }[],
      delayedCall(delay: number, callback: () => void) {
        const entry = {
          delay,
          loop: false,
          callback,
          removed: false,
          remove() {
            this.removed = true;
          },
        };
        this.timers.push(entry);
        return entry;
      },
      addEvent(cfg: { delay: number; loop: boolean; callback: () => void }) {
        const entry = {
          delay: cfg.delay,
          loop: cfg.loop,
          callback: cfg.callback,
          removed: false,
          remove() {
            this.removed = true;
          },
        };
        this.timers.push(entry);
        return entry;
      },
    };
    tweens = {
      add: vi.fn((cfg: { targets?: FakeDisplayObject; scaleY?: number; onComplete?: () => void }) => {
        if (cfg.targets && typeof cfg.scaleY === "number") {
          cfg.targets.scaleY = cfg.scaleY;
        }
        cfg.onComplete?.();
        return {};
      }),
      killTweensOf: vi.fn(),
      killAll: vi.fn(),
    };
    add = {
      created: [] as FakeDisplayObject[],
      image: (x: number, y: number, key: string) => {
        const obj = new FakeDisplayObject().setPosition(x, y).setTexture(key);
        this.add.created.push(obj);
        return obj;
      },
      graphics: () => {
        const obj = new FakeDisplayObject();
        this.add.created.push(obj);
        return obj;
      },
      text: (x: number, y: number, text: string) => {
        const obj = new FakeDisplayObject().setPosition(x, y).setText(text);
        this.add.created.push(obj);
        return obj;
      },
    };
  }

  let floatCall = 0;

  return {
    default: {
      Scene: FakeScene,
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
        Between: (min: number) => min,
        FloatBetween: (min: number, max: number) => {
          const t = ((floatCall++ * 37) % 100) / 100;
          return min + t * (max - min);
        },
      },
    },
  };
});

import { inputAdapter } from "../systems/InputAdapter";
import {
  QUICK_DRAW_WINDOW_MS,
  TargetRushScene,
  buildFinalScores,
  clampScore,
  computeWinnerIds,
  formatClock,
  isQuickDrawHit,
  pickTargetAtPoint,
  pointInCircle,
  recordLaneHit,
  scoreForShot,
  toScreenPoint,
  type GalleryLaneId,
} from "./TargetRushScene";
import type { ScenePlayer, SceneScore } from "../types";

const PLAYERS: ScenePlayer[] = [
  { id: "p1", name: "P1", color: "#7C8CFF" },
  { id: "p2", name: "P2", color: "#F2A65A" },
  { id: "p3", name: "P3", color: "#5AD1A8" },
  { id: "p4", name: "P4", color: "#E86A8E" },
];

beforeEach(() => {
  inputAdapter.reset();
});

describe("TargetRushScene gallery helpers", () => {
  it("maps normalized [-1, 1] aim coordinates to screen bounds", () => {
    expect(toScreenPoint(-1, -1, 1280, 720)).toEqual({ x: 0, y: 0 });
    expect(toScreenPoint(0, 0, 1280, 720)).toEqual({ x: 640, y: 360 });
    expect(toScreenPoint(1, 1, 1280, 720)).toEqual({ x: 1280, y: 720 });
    expect(toScreenPoint(2.5, -3, 1000, 500)).toEqual({ x: 1000, y: 0 });
  });

  it("checks circle hit geometry including boundary", () => {
    expect(pointInCircle(100, 100, 100, 100, 45)).toBe(true);
    expect(pointInCircle(145, 100, 100, 100, 45)).toBe(true);
    expect(pointInCircle(146, 100, 100, 100, 45)).toBe(false);
  });

  it("picks the topmost unresolved target under a shot", () => {
    const lower = { id: "low", x: 300, y: 300, radius: 50, depth: 10, resolved: false };
    const upper = { id: "high", x: 315, y: 310, radius: 44, depth: 14, resolved: false };
    const resolved = { id: "done", x: 310, y: 305, radius: 60, depth: 18, resolved: true };

    expect(pickTargetAtPoint([lower, upper, resolved], 310, 305)?.id).toBe("high");
    expect(pickTargetAtPoint([lower, upper, resolved], 270, 290)?.id).toBe("low");
    expect(pickTargetAtPoint([lower, upper, resolved], 500, 500)).toBeNull();
  });

  it("awards Quick-Draw speed bonuses on fast normal/bonus hits and tracks 3-rail sweeps", () => {
    expect(isQuickDrawHit("normal", 300)).toBe(true);
    expect(isQuickDrawHit("normal", QUICK_DRAW_WINDOW_MS)).toBe(true);
    expect(isQuickDrawHit("normal", QUICK_DRAW_WINDOW_MS + 1)).toBe(false);
    expect(isQuickDrawHit("penalty", 100)).toBe(false);

    expect(scoreForShot("normal", 250)).toBe(15);
    expect(scoreForShot("normal", 1400)).toBe(10);
    expect(scoreForShot("bonus", 400)).toBe(30);
    expect(scoreForShot("bonus", 1200)).toBe(25);
    expect(scoreForShot("penalty", 100)).toBe(-15);

    const lanes = new Set<GalleryLaneId>();
    expect(recordLaneHit(lanes, "upper-rail", "normal")).toBe(false);
    expect(recordLaneHit(lanes, "middle-rail", "normal")).toBe(false);
    // Hitting a penalty clears progress toward the 3-rail sweep
    expect(recordLaneHit(lanes, "front-lane", "penalty")).toBe(false);
    expect(lanes.size).toBe(0);

    expect(recordLaneHit(lanes, "upper-rail", "normal")).toBe(false);
    expect(recordLaneHit(lanes, "middle-rail", "bonus")).toBe(false);
    expect(recordLaneHit(lanes, "front-lane", "normal")).toBe(true);
    expect(lanes.size).toBe(0);
  });

  it("formats countdowns, identifies winners, and builds GameResult-valid integer scores", () => {
    expect(formatClock(10_000)).toBe("10s");
    expect(formatClock(65_000)).toBe("1:05");
    expect(formatClock(0)).toBe("0s");

    const map = new Map<string, { score: number }>([
      ["p1", { score: 45.6 }],
      ["p2", { score: -15 }],
      ["p3", { score: 250_000 }],
    ]);

    const finalScores = buildFinalScores(PLAYERS, map);
    expect(finalScores).toEqual([
      { playerId: "p1", score: 46 },
      { playerId: "p2", score: -15 },
      { playerId: "p3", score: 100_000 },
      { playerId: "p4", score: 0 },
    ]);
    expect(
      GameResult.safeParse({
        results: finalScores.map((r) => ({ ...r, disconnected: false })),
      }).success,
    ).toBe(true);
    expect(clampScore(-200_000)).toBe(-100_000);

    expect(computeWinnerIds(PLAYERS, map)).toEqual(new Set(["p3"]));
    expect(computeWinnerIds(PLAYERS, new Map([["p1", { score: 0 }]]))).toEqual(new Set());
  });
});

describe("TargetRushScene lifecycle", () => {
  it("preloads gallery background, target sprites, and SFX without static crosshair filenames", () => {
    const scene = new TargetRushScene();
    scene.preload();

    const loadState = scene.load as unknown as {
      images: { key: string; url: string }[];
      audioFiles: { key: string; url: string }[];
    };

    expect(loadState.images.some((img) => img.url.includes("crosshair-"))).toBe(false);
    expect(loadState.images).toHaveLength(11);
    expect(loadState.audioFiles).toHaveLength(6);
  });

  it("runs a 4-player gallery round with Quick-Draw hits, double-hit prevention, resize, single endRound, and shutdown", () => {
    const onRoundEnd = vi.fn<(scores: SceneScore[]) => void>();
    const scene = new TargetRushScene();
    scene.registry.set("players", PLAYERS);
    scene.registry.set("round", { durationMs: 5000, onRoundEnd });

    inputAdapter.pushAction({ playerId: "p1", kind: "fire", seq: 1, x: 0, y: 0 });

    scene.init();
    scene.create();

    const timeState = scene.time as unknown as {
      timers: { delay: number; callback: () => void; removed: boolean }[];
    };
    timeState.timers[0]!.callback();

    const addState = scene.add as unknown as {
      created: { x: number; y: number; textureKey: string; destroyed: boolean }[];
    };
    const liveTarget = addState.created.find((obj) => obj.textureKey.startsWith("tr-target-"));
    expect(liveTarget).toBeDefined();

    const nx = (liveTarget!.x / 1280) * 2 - 1;
    const ny = (liveTarget!.y / 720) * 2 - 1;

    inputAdapter.pushPointer({ playerId: "p1", x: nx, y: ny });
    inputAdapter.pushPointer({ playerId: "p2", x: nx, y: ny });
    inputAdapter.pushAction({ playerId: "p1", kind: "fire", seq: 2, x: nx, y: ny });
    inputAdapter.pushAction({ playerId: "p2", kind: "fire", seq: 1, x: nx, y: ny });

    scene.update(16, 16);

    const scaleState = scene.scale as unknown as {
      width: number;
      height: number;
      on: ReturnType<typeof vi.fn>;
      off: ReturnType<typeof vi.fn>;
    };
    scaleState.width = 1600;
    scaleState.height = 900;
    const resizeCb = scaleState.on.mock.calls.find((call) => call[0] === "resize")?.[1] as
      | (() => void)
      | undefined;
    resizeCb?.call(scene);

    scene.update(5100, 5100);
    scene.update(5200, 100);

    expect(onRoundEnd).toHaveBeenCalledTimes(1);
    const results = onRoundEnd.mock.calls[0]![0];
    expect(
      GameResult.safeParse({
        results: results.map((r) => ({ ...r, disconnected: false })),
      }).success,
    ).toBe(true);
    expect(results[0]!.score).toBeGreaterThan(0);
    expect(results[1]!.score).toBe(0);

    const eventsState = scene.events as unknown as { emit: (e: string) => void };
    eventsState.emit("shutdown");
    expect(scaleState.off).toHaveBeenCalledWith("resize", expect.any(Function), scene);
    expect(timeState.timers.every((t) => t.removed)).toBe(true);
  });
});
