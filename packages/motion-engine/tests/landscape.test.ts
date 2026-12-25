import { describe, expect, it } from "vitest";
import { calibrate, fromEuler, toPointer, type Mat3 } from "../src";

// Landscape: screen to player, back to host (reference +y), charging port on the player's right.
const neutral = { alpha: 90, beta: 0, gamma: -90 };
const result = calibrate(neutral, 0);
if (!result.ok) throw new Error(result.reason);
const cal = result.state;
const right = (yaw: number) => ({ ...neutral, alpha: 90 - yaw });
// Spec ranges (gamma in [-90, 90)) make alpha and beta jump by 180 when tilting up past neutral.
const up = (pitch: number, yaw = 0) => ({ alpha: 270 - yaw, beta: 180 - 360, gamma: 90 - pitch });
const down = (pitch: number, yaw = 0) => ({ alpha: 90 - yaw, beta: 0, gamma: -90 + pitch });

const same = (a: Mat3, b: number[]) => a.forEach((v, i) => expect(v).toBeCloseTo(b[i]));
const point = (s: typeof neutral, x: number, y: number) => {
  const p = toPointer(s, cal)!;
  expect(p.x).toBeCloseTo(x);
  expect(p.y).toBeCloseTo(y);
};

describe("known rotations", () => {
  it("90 degrees about each axis", () => {
    same(fromEuler(90, 0, 0), [0, -1, 0, 1, 0, 0, 0, 0, 1]);
    same(fromEuler(0, 90, 0), [1, 0, 0, 0, 0, -1, 0, 1, 0]);
    same(fromEuler(0, 0, 90), [0, 0, 1, 0, 1, 0, -1, 0, 0]);
  });
  it("composes as Rz Rx Ry", () => {
    same(fromEuler(90, 90, 90), [-1, 0, 0, 0, 0, 1, 0, 1, 0]);
  });
  it("landscape neutral: device x is up, y is -x, z is -y", () => {
    same(fromEuler(90, 0, -90), [0, -1, 0, 0, 0, -1, 1, 0, 0]);
  });
});

describe("landscape grip", () => {
  it("left and right", () => {
    point(right(10), 0.4, 0);
    point(right(-10), -0.4, 0);
  });
  it("up and down, across the Euler flip", () => {
    point(up(9), 0, -0.5);
    point(down(9), 0, 0.5);
  });
  it("combined movements", () => {
    point(up(9, 10), 0.4, -0.5);
    point(down(9, -10), -0.4, 0.5);
  });
  it("wrist roll (beta in this grip) does not move the pointer", () => {
    point({ ...neutral, beta: 30 }, 0, 0);
    point({ ...neutral, beta: -30 }, 0, 0);
  });
});

describe("invalid input", () => {
  it.each([0, -1, NaN, Infinity])("rejects sensitivity %s", (s) => {
    expect(calibrate(neutral, 0, s)).toEqual({ ok: false, reason: "invalid-settings" });
  });
  it("rejects a non-finite timestamp or reading", () => {
    expect(calibrate(neutral, NaN)).toEqual({ ok: false, reason: "invalid-settings" });
    expect(calibrate({ ...neutral, beta: Infinity }, 0)).toEqual({ ok: false, reason: "invalid-reading" });
    expect(toPointer({ ...neutral, gamma: NaN }, cal)).toBeNull();
  });
  it("rejects a corrupted restored calibration", () => {
    const bad = JSON.parse(JSON.stringify({ ...cal, sensitivity: NaN }));
    expect(toPointer(neutral, bad)).toBeNull();
    expect(toPointer(neutral, { ...cal, referenceRotation: [1] as unknown as Mat3 })).toBeNull();
  });
  it("rejects a near-vertical neutral (phone flat)", () => {
    expect(calibrate({ alpha: 0, beta: 0, gamma: 0 }, 0)).toEqual({ ok: false, reason: "too-steep" });
    expect(calibrate(up(59), 0).ok).toBe(true);
    expect(calibrate(up(61), 0).ok).toBe(false);
  });
});
