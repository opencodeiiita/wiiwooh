import { describe, expect, it } from "vitest";
import { rankResults } from "./results";

const players = [
  { id: "one", name: "One", color: "sky" },
  { id: "two", name: "Two", color: "#FB923C" },
  { id: "three", name: "Three", color: "green" },
  { id: "four", name: "Four", color: "pink" },
];

describe("rankResults", () => {
  it("sorts scores descending without mutating inputs and shares ranks for ties", () => {
    const results = [
      { playerId: "four", score: -50, disconnected: true },
      { playerId: "two", score: 90, disconnected: false },
      { playerId: "one", score: 90, disconnected: false },
      { playerId: "three", score: 0, disconnected: false },
    ];
    expect(rankResults(players, results).map(({ playerId, rank, seat, disconnected }) => ({ playerId, rank, seat, disconnected }))).toEqual([
      { playerId: "one", rank: 1, seat: 1, disconnected: false },
      { playerId: "two", rank: 1, seat: 2, disconnected: false },
      { playerId: "three", rank: 3, seat: 3, disconnected: false },
      { playerId: "four", rank: 4, seat: 4, disconnected: true },
    ]);
    expect(results[0].playerId).toBe("four");
  });

  it("handles solo negative scores, empty results, and missing player records", () => {
    expect(rankResults(players, [{ playerId: "one", score: -10, disconnected: false }])[0]).toMatchObject({ rank: 1, score: -10, color: "#38BDF8" });
    expect(rankResults(players, [])).toEqual([]);
    expect(rankResults([], [{ playerId: "lost", score: 5, disconnected: true }])[0]).toMatchObject({ name: "Unknown player", seat: null, rank: 1 });
  });
});
