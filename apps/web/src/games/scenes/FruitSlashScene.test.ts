import { GameResult } from "@wiiwooh/shared";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { inputAdapter } from "../systems/InputAdapter";
import { FruitSlashScene, slashHits, swingScore } from "./FruitSlashScene";

vi.mock("phaser", () => ({
  default: {
    Scene: class {},
    Scenes: { Events: { SHUTDOWN: "shutdown" } },
    Scale: { Events: { RESIZE: "resize" } },
    Display: { Color: { HexStringToColor: () => ({ color: 0 }) } },
    Math: {
      Between: (min: number) => min,
      FloatBetween: (min: number) => min,
      Linear: (a: number) => a,
    },
  },
}));

/** Stands in for any Phaser object: keeps the given props, and every other call is a chainable no-op. */
const fake = (props: object = {}) =>
  new Proxy(props, {
    get: (o, key) => (key in o ? o[key as keyof typeof o] : () => fake()),
  }) as never;

const PLAYERS = ["p1", "p2", "p3", "p4"].map((id) => ({ id, name: id, color: "#ffffff" }));

function startRound() {
  const onRoundEnd = vi.fn();
  const halves: { velocity?: [number, number]; rotation?: number }[] = [];
  const listeners = new Set<unknown>();
  const targets: object[] = [];
  let shutdown = () => {};
  const target = (key: string, x: number, y: number) =>
    targets.push(
      fake({
        x,
        y,
        rotation: 0,
        displayWidth: 100,
        texture: { key },
        body: { velocity: { x: 0, y: 0 } },
        destroy() {
          targets.splice(targets.indexOf(this), 1);
        },
      }),
    );
  const half = () => {
    const h: (typeof halves)[number] = {};
    halves.push(h);
    const self: object = fake({
      setDisplaySize: () => self,
      setAngularVelocity: () => self,
      setRotation: (r: number) => ((h.rotation = r), self),
      setVelocity: (x: number, y: number) => ((h.velocity = [x, y]), self),
    });
    return self;
  };
  const scene = Object.assign(new FruitSlashScene(), {
    registry: new Map<string, unknown>([
      ["players", PLAYERS],
      ["round", { durationMs: 1000, onRoundEnd }],
    ]),
    scale: {
      width: 1000,
      height: 1000,
      on: (_: string, f: unknown) => listeners.add(f),
      off: (_: string, f: unknown) => listeners.delete(f),
    },
    events: { once: (_: string, f: () => void) => (shutdown = f) },
    physics: fake({
      world: { gravity: { y: 1 } },
      add: fake({ group: () => fake({ getChildren: () => targets }), image: half }),
    }),
    time: fake({
      delayedCall: () =>
        fake({ getRemaining: () => 1, getProgress: () => 0, getRemainingSeconds: () => 1 }),
    }),
    cache: { audio: { exists: () => false } },
    add: fake(),
    tweens: fake(),
    cameras: { main: fake() },
  }) as unknown as {
    seats: { score: number; streak: number }[];
    init(): void;
    create(): void;
    update(): void;
    finish(): void;
  };
  scene.init();
  scene.create();
  return { scene, onRoundEnd, halves, listeners, target, shutdown: () => shutdown() };
}

describe("Fruit Slash rules", () => {
  it("hits along the swing angle, not across it", () => {
    expect(slashHits(90, 0, 0, 100, 20)).toBe(true);
    expect(slashHits(0, 90, 0, 100, 20)).toBe(false);
    expect(slashHits(0, 90, Math.PI / 2, 100, 20)).toBe(true);
    expect(slashHits(119, 0, 0, 100, 20)).toBe(true); // just past the tip, still touching
    expect(slashHits(121, 0, 0, 100, 20)).toBe(false);
  });

  it("rewards combos and always charges for bombs", () => {
    expect([1, 2, 3].map((n) => swingScore(n, 0))).toEqual([10, 30, 50]);
    expect(swingScore(0, 1)).toBe(-30);
    expect(swingScore(1, 1)).toBe(-20);
    expect(swingScore(0, 0)).toBe(0);
  });
});

describe("Fruit Slash round", () => {
  beforeEach(() => vi.stubGlobal("matchMedia", () => ({ matches: true })));
  afterEach(() => {
    vi.unstubAllGlobals();
    inputAdapter.reset();
  });

  const swing = (playerId: string, seq: number, angle = 0) => {
    inputAdapter.pushPointer({ playerId, x: 0, y: 0 });
    inputAdapter.pushAction({ playerId, kind: "swing", seq, angle, strength: 1 });
  };

  it("scores each player separately and reports once, in the shape the server accepts", () => {
    swing("p1", 0); // queued before the round, must not count
    const { scene, onRoundEnd, target } = startRound();
    target("fs-fruit-1", 500, 500);
    target("fs-fruit-2", 600, 500);
    swing("p2", 1);
    swing("p3", 1); // too late: p2 already cut both
    scene.update();
    target("fs-bomb", 500, 500);
    swing("p4", 1);
    scene.update();
    scene.finish();
    scene.finish();

    expect(onRoundEnd).toHaveBeenCalledTimes(1);
    const scores = onRoundEnd.mock.calls[0][0] as { playerId: string; score: number }[];
    expect(scores.map((s) => s.score)).toEqual([0, 30, 0, -30]);
    expect(
      GameResult.safeParse({ results: scores.map((s) => ({ ...s, disconnected: false })) }).success,
    ).toBe(true);
  });

  it.each([0, 0.7, Math.PI / 2, -2.5])("splits the fruit along a swing of %f rad", (angle) => {
    const { scene, halves, target } = startRound();
    target("fs-fruit-1", 500, 500);
    swing("p1", 1, angle);
    scene.update();
    const [left, right] = halves;
    expect(Math.abs(Math.sin(right.rotation! - angle))).toBeCloseTo(1); // cut edge lies on the slash
    expect(right.velocity![0] * Math.cos(angle) + right.velocity![1] * Math.sin(angle)).toBeCloseTo(
      0,
    ); // halves part across it
    expect(left.velocity![0]).toBeCloseTo(-right.velocity![0]);
  });

  it("keeps a streak until a bomb or a miss, without changing the score", () => {
    const { scene, target } = startRound();
    const streaks = ["fs-fruit-1", "fs-fruit-2", "fs-bomb", "fs-fruit-3", ""].map((key, i) => {
      if (key) target(key, 500, 500);
      swing("p1", i + 1);
      scene.update();
      return scene.seats[0].streak;
    });
    expect(streaks).toEqual([1, 2, 0, 1, 0]);
    expect(scene.seats[0].score).toBe(10 + 10 - 30 + 10);
  });

  it("removes its resize listener on shutdown", () => {
    const { listeners, shutdown } = startRound();
    expect(listeners.size).toBe(1);
    shutdown();
    expect(listeners.size).toBe(0);
  });
});
