import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import ResultsScreen, {
  getHeadline,
  rankResults,
  type ResultsPlayer,
} from "./ResultsScreen";

const FOUR_PLAYERS: ResultsPlayer[] = [
  { id: "p1", name: "Riya", color: "sky" },
  { id: "p2", name: "Kabir", color: "orange" },
  { id: "p3", name: "Maya", color: "green" },
  { id: "p4", name: "Dev", color: "pink" },
];

describe("ResultsScreen ranking & rendering", () => {
  it("sorts by score descending, gives ties the same rank (1, 1, 3, 4), and preserves disconnected status", () => {
    const ranked = rankResults(FOUR_PLAYERS, [
      { playerId: "p1", score: 730, disconnected: false },
      { playerId: "p2", score: 920, disconnected: false },
      { playerId: "p3", score: 920, disconnected: false },
      { playerId: "p4", score: 420, disconnected: true },
    ]);

    expect(ranked.map((r) => ({ id: r.playerId, rank: r.rank, winner: r.isWinner, tied: r.isTied }))).toEqual([
      { id: "p2", rank: 1, winner: true, tied: true },
      { id: "p3", rank: 1, winner: true, tied: true },
      { id: "p1", rank: 3, winner: false, tied: false },
      { id: "p4", rank: 4, winner: false, tied: false },
    ]);
    expect(ranked[3].disconnected).toBe(true);
    expect(getHeadline(ranked)).toBe("Kabir & Maya tie!");
  });

  it("handles 1 player, negative scores, and empty results safely", () => {
    const one = rankResults([FOUR_PLAYERS[0]], [{ playerId: "p1", score: 500 }]);
    expect(one).toHaveLength(1);
    expect(getHeadline(one)).toBe("Riya wins!");

    const neg = rankResults(FOUR_PLAYERS.slice(0, 2), [
      { playerId: "p1", score: -90, disconnected: true },
      { playerId: "p2", score: -30, disconnected: false },
    ]);
    expect(neg.map((r) => r.score)).toEqual([-30, -90]);
    expect(getHeadline(neg)).toBe("Kabir wins!");

    const empty = rankResults(FOUR_PLAYERS, []);
    expect(empty).toEqual([]);
    expect(getHeadline(empty)).toBe("Round Complete");
  });

  it("renders 1-player, 4-player, tie, negative, and empty states cleanly", () => {
    const html4 = renderToStaticMarkup(
      <ResultsScreen
        players={FOUR_PLAYERS}
        results={[
          { playerId: "p1", score: 730, disconnected: false },
          { playerId: "p2", score: 1040, disconnected: false },
          { playerId: "p3", score: 860, disconnected: false },
          { playerId: "p4", score: 420, disconnected: true },
        ]}
        roomCode="W7K9"
        onPlayAgain={vi.fn()}
        onBackToLobby={vi.fn()}
      />,
    );
    expect(html4).toContain("Kabir wins!");
    expect(html4).toContain("1,040");
    expect(html4).toContain("DISCONNECTED");
    expect(html4).toContain("Play Again");
    expect(html4).toContain("Back to Lobby");

    const htmlTie = renderToStaticMarkup(
      <ResultsScreen
        players={FOUR_PLAYERS.slice(0, 2)}
        results={[
          { playerId: "p1", score: 500 },
          { playerId: "p2", score: 500 },
        ]}
        onBackToLobby={vi.fn()}
      />,
    );
    expect(htmlTie).toContain("Riya &amp; Kabir tie!");
    expect(htmlTie).toContain("TIED 1ST");

    const htmlEmpty = renderToStaticMarkup(
      <ResultsScreen players={[]} results={[]} onBackToLobby={vi.fn()} />,
    );
    expect(htmlEmpty).toContain("Round Complete");
    expect(htmlEmpty).toContain("No scores were recorded");
  });
});
