import { describe, expect, it } from "vitest";
import { rankResults } from "./rankResults";

const run = (...scores: number[]) =>
  rankResults(scores.map((score, i) => ({ playerId: `p${i}`, score })));

describe("rankResults", () => {
  it("sorts high to low, including negatives", () => {
    expect(run(-5, 10, 0).map((r) => r.score)).toEqual([10, 0, -5]);
  });
  it("shares ranks on ties and skips the next one", () => {
    expect(run(9, 9, 3, 1).map((r) => r.rank)).toEqual([1, 1, 3, 4]);
  });
  it("handles empty results without mutating input", () => {
    expect(run()).toEqual([]);
    const input = [{ playerId: "a", score: 1 }, { playerId: "b", score: 2 }];
    rankResults(input);
    expect(input[0].playerId).toBe("a");
  });
});
