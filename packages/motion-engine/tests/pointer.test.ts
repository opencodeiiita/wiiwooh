import { describe, expect, it } from "vitest";
import { calibrate, fromEuler, multiply, toPointer, transpose } from "../src";

// Phone upright, back facing reference +y (towards the host).
const neutral = { alpha: 0, beta: 90, gamma: 0 };
const result = calibrate(neutral, 0);
if (!result.ok) throw new Error(result.reason);
const cal = result.state;

describe("rotation", () => {
  it("R times its transpose is identity", () => {
    const r = fromEuler(33, 71, -20);
    multiply(r, transpose(r)).forEach((v, i) => expect(v).toBeCloseTo(i % 4 === 0 ? 1 : 0));
  });
});

describe("toPointer", () => {
  it("is centred at neutral", () => {
    const p = toPointer(neutral, cal)!;
    expect(p.x).toBeCloseTo(0);
    expect(p.y).toBeCloseTo(0);
  });
  it("turning right gives +x, across the alpha wrap", () => {
    expect(toPointer({ ...neutral, alpha: 350 }, cal)!.x).toBeCloseTo(0.4);
  });
  it("tilting up gives -y", () => {
    expect(toPointer({ ...neutral, beta: 99 }, cal)!.y).toBeCloseTo(-0.5);
  });
  it("clamps to the edge", () => {
    expect(toPointer({ ...neutral, alpha: 90 }, cal)!.x).toBe(-1);
  });
  it("ignores missing readings", () => {
    expect(toPointer({ ...neutral, alpha: null }, cal)).toBeNull();
  });
  it("calibration survives JSON", () => {
    expect(toPointer(neutral, JSON.parse(JSON.stringify(cal)))).toEqual(toPointer(neutral, cal));
  });
});
