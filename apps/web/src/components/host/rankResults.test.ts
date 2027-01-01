import { describe, expect, it } from "vitest";
import { rankResults } from "./rankResults";

const players = ["a", "b", "c", "d"].map((id) => ({ id, name: id, color: "#fff" }));

describe("rankResults", () => {
  it("uses competition ranks, stable ties and negative scores without mutating inputs", () => {
    const results = [0, -10, -10, -40].map((score, index) => ({
      playerId: players[index].id,
      score,
      disconnected: index === 2,
    }));
    const original = structuredClone(results);
    const ranked = rankResults([...players].reverse(), results);
    expect(ranked.map(({ id, rank, score }) => [id, rank, score])).toEqual([
      ["a", 1, 0],
      ["c", 2, -10],
      ["b", 2, -10],
      ["d", 4, -40],
    ]);
    expect(ranked[1].disconnected).toBe(true);
    expect(results).toEqual(original);
    expect(players.map((p) => p.id)).toEqual(["a", "b", "c", "d"]);
  });

  it("ignores unknown, invalid and duplicate entries and omits missing scores", () => {
    const ranked = rankResults(
      [...players, players[0]],
      [
        { playerId: "unknown", score: 999, disconnected: false },
        { playerId: "a", score: NaN, disconnected: false },
        { playerId: "a", score: 15, disconnected: false },
        { playerId: "a", score: 100, disconnected: true },
      ],
    );
    expect(ranked.map(({ id, score, rank }) => [id, score, rank])).toEqual([["a", 15, 1]]);
    expect(rankResults(players, [])).toEqual([]);
  });
});
