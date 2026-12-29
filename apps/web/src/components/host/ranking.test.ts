import { describe, expect, it } from "vitest";
import { rankResults, type ResultPlayer } from "./ranking";

const players: ResultPlayer[] = [
  { id: "a", name: "Asha", color: "#38b6ff" },
  { id: "b", name: "Bala", color: "#ff9f43" },
  { id: "c", name: "Chitra", color: "#2ee6c8" },
  { id: "d", name: "Dev", color: "#ff5c8a" },
];

describe("rankResults", () => {
  it("ranks highest score first and keeps player identity", () => {
    const ranked = rankResults(players, [
      { playerId: "a", score: 820 },
      { playerId: "b", score: 1240 },
      { playerId: "c", score: 640 },
      { playerId: "d", score: 310, disconnected: true },
    ]);
    expect(ranked.map((entry) => entry.player.name)).toEqual(["Bala", "Asha", "Chitra", "Dev"]);
    expect(ranked.map((entry) => entry.rank)).toEqual([1, 2, 3, 4]);
    expect(ranked[0].playerIndex).toBe(1);
    expect(ranked[3].disconnected).toBe(true);
    expect(ranked[0].disconnected).toBe(false);
  });

  it("gives tied players the same rank and skips the next rank", () => {
    const ranked = rankResults(players, [
      { playerId: "a", score: 900 },
      { playerId: "b", score: 900 },
      { playerId: "c", score: 500 },
    ]);
    expect(ranked.map((entry) => entry.rank)).toEqual([1, 1, 3]);
    // Tie order follows the order results arrived in.
    expect(ranked[0].player.id).toBe("a");
    expect(ranked[1].player.id).toBe("b");
  });

  it("handles a single player", () => {
    const ranked = rankResults(players, [{ playerId: "c", score: 42 }]);
    expect(ranked).toHaveLength(1);
    expect(ranked[0].rank).toBe(1);
    expect(ranked[0].playerIndex).toBe(2);
  });

  it("returns an empty list when there are no results", () => {
    expect(rankResults(players, [])).toEqual([]);
    expect(rankResults([], [])).toEqual([]);
  });

  it("ignores results for unknown players and duplicate results", () => {
    const ranked = rankResults(players, [
      { playerId: "ghost", score: 9999 },
      { playerId: "a", score: 100 },
      { playerId: "a", score: 200 },
    ]);
    expect(ranked).toHaveLength(1);
    expect(ranked[0].score).toBe(100);
  });

  it("ranks negative scores after zero and positive scores", () => {
    const ranked = rankResults(players, [
      { playerId: "a", score: -120 },
      { playerId: "b", score: 250 },
      { playerId: "c", score: 0 },
      { playerId: "d", score: -50 },
    ]);
    expect(ranked.map((entry) => entry.player.id)).toEqual(["b", "c", "d", "a"]);
    expect(ranked.map((entry) => entry.score)).toEqual([250, 0, -50, -120]);
    expect(ranked.map((entry) => entry.rank)).toEqual([1, 2, 3, 4]);
  });
});
