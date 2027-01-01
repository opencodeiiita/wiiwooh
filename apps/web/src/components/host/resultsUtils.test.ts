import { describe, expect, it } from "vitest";
import {
  buildResultsHeadline,
  formatRank,
  formatScore,
  rankResults,
  type ResultsPlayer,
} from "./resultsUtils";

const PLAYERS: ResultsPlayer[] = [
  { id: "p1", name: "Riya", color: "sky" },
  { id: "p2", name: "Kabir", color: "orange" },
  { id: "p3", name: "Maya", color: "green" },
  { id: "p4", name: "Dev", color: "pink" },
];

describe("rankResults", () => {
  it("sorts 4 players descending and preserves disconnected status", () => {
    const ranked = rankResults(PLAYERS, [
      { playerId: "p1", score: 730, disconnected: false },
      { playerId: "p2", score: 1040, disconnected: false },
      { playerId: "p3", score: 860, disconnected: false },
      { playerId: "p4", score: 420, disconnected: true },
    ]);

    expect(ranked.map((r) => [r.rank, r.name, r.score, r.disconnected, r.isWinner])).toEqual([
      [1, "Kabir", 1040, false, true],
      [2, "Maya", 860, false, false],
      [3, "Riya", 730, false, false],
      [4, "Dev", 420, true, false],
    ]);
    expect(buildResultsHeadline(ranked)).toBe("Kabir wins!");
  });

  it("handles 1 player", () => {
    const ranked = rankResults([PLAYERS[0]], [
      { playerId: "p1", score: 250, disconnected: false },
    ]);

    expect(ranked).toHaveLength(1);
    expect(ranked[0]).toMatchObject({
      rank: 1,
      name: "Riya",
      score: 250,
      isWinner: true,
    });
    expect(buildResultsHeadline(ranked)).toBe("Riya wins!");
  });

  it("assigns the same rank on ties and skips subsequent ranks", () => {
    const ranked = rankResults(PLAYERS, [
      { playerId: "p1", score: 500, disconnected: false },
      { playerId: "p2", score: 860, disconnected: false },
      { playerId: "p3", score: 860, disconnected: false },
      { playerId: "p4", score: 120, disconnected: false },
    ]);

    expect(ranked.map((r) => [r.rank, r.name, r.isWinner])).toEqual([
      [1, "Kabir", true],
      [1, "Maya", true],
      [3, "Riya", false],
      [4, "Dev", false],
    ]);
    expect(buildResultsHeadline(ranked)).toBe("Kabir & Maya tie!");
  });

  it("handles a 4-way tie cleanly", () => {
    const ranked = rankResults(
      PLAYERS,
      PLAYERS.map((p) => ({ playerId: p.id, score: 0, disconnected: false })),
    );

    expect(ranked.every((r) => r.rank === 1 && r.isWinner)).toBe(true);
    expect(buildResultsHeadline(ranked)).toBe("All players tie!");
  });

  it("ranks negative scores correctly", () => {
    const ranked = rankResults(PLAYERS.slice(0, 3), [
      { playerId: "p1", score: -30, disconnected: false },
      { playerId: "p2", score: -5, disconnected: false },
      { playerId: "p3", score: -15, disconnected: true },
    ]);

    expect(ranked.map((r) => [r.rank, r.name, r.score, r.disconnected])).toEqual([
      [1, "Kabir", -5, false],
      [2, "Maya", -15, true],
      [3, "Riya", -30, false],
    ]);
    expect(buildResultsHeadline(ranked)).toBe("Kabir wins!");
  });

  it("returns an empty list and clear headline when results are empty", () => {
    const ranked = rankResults(PLAYERS, []);
    expect(ranked).toEqual([]);
    expect(buildResultsHeadline(ranked)).toBe("No scores recorded");
  });

  it("falls back safely when a result playerId is missing from players", () => {
    const ranked = rankResults([], [{ playerId: "ghost", score: 40, disconnected: true }]);
    expect(ranked[0]).toMatchObject({
      playerId: "ghost",
      name: "ghost",
      rank: 1,
      disconnected: true,
    });
  });
});

describe("formatting helpers", () => {
  it("pads ranks to 2 digits and formats scores with separators", () => {
    expect(formatRank(1)).toBe("01");
    expect(formatRank(4)).toBe("04");
    expect(formatScore(1040)).toBe("1,040");
    expect(formatScore(-15)).toBe("-15");
  });
});
