import { Children, isValidElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { ResultsScreen } from "./ResultsScreen";
import { rankResults, type Result } from "./resultsRanking";

const players = [
  { id: "a", name: "Riya", color: "sky" },
  { id: "b", name: "Kabir", color: "#FB923C" },
  { id: "c", name: "Maya", color: "green" },
  { id: "d", name: "Dev", color: "pink" },
];

function scores(...values: number[]): Result[] {
  return values.map((score, i) => ({ playerId: players[i].id, score }));
}

describe("rankResults", () => {
  it("sorts numerically, preserving scores and seats without reordering the input", () => {
    const results = Object.freeze(scores(-2, 0, -10, 20));
    expect(rankResults(players, results)).toMatchObject([
      { rank: 1, score: 20, seat: 4, name: "Dev" },
      { rank: 2, score: 0, seat: 2, name: "Kabir", color: "#FB923C" },
      { rank: 3, score: -2, seat: 1, name: "Riya", color: "#38BDF8" },
      { rank: 4, score: -10, seat: 3, name: "Maya" },
    ]);
  });

  it.each([
    { values: [2, 10, 10, 1], ranks: [1, 1, 3, 4] },
    { values: [0, -2, -4, -2], ranks: [1, 2, 2, 4] },
    { values: [-8, -8, -1, -2], ranks: [1, 2, 3, 3] },
    { values: [9, 9, 1, 9], ranks: [1, 1, 1, 4] },
    { values: [0, 0, 0, 0], ranks: [1, 1, 1, 1] },
  ])("gives $values competition ranks $ranks", ({ values, ranks }) => {
    expect(rankResults(players, scores(...values)).map(({ rank }) => rank)).toEqual(ranks);
  });

  it("breaks ties by connection, then result order, without changing ranks", () => {
    const standings = rankResults(players, [
      { playerId: "d", score: 7, disconnected: true },
      { playerId: "c", score: 7 },
      { playerId: "b", score: 7, disconnected: true },
      { playerId: "a", score: 7, disconnected: false },
    ]);
    expect(standings.map(({ playerId }) => playerId)).toEqual(["c", "a", "d", "b"]);
    expect(standings.every(({ rank }) => rank === 1)).toBe(true);
  });

  it("uses the first finite result per player and keeps unknown players anonymous", () => {
    const standings = rankResults(players, [
      ...scores(NaN, Infinity, -Infinity),
      { playerId: "a", score: -2 },
      { playerId: "a", score: 42 },
      { playerId: "unknown", score: -3 },
    ]);
    expect(standings).toMatchObject([
      { playerId: "a", rank: 1, score: -2 },
      {
        rank: 2,
        name: "Unknown player",
        seat: null,
        color: expect.stringMatching(/^#[\da-f]{6}$/i),
      },
    ]);
  });
});

describe("ResultsScreen", () => {
  function render(results: Result[], roster = players) {
    return renderToStaticMarkup(
      <ResultsScreen players={roster} results={results} onBackToLobby={vi.fn()} />,
    );
  }

  it("announces a solo winner, retaining the full name and formatted score", () => {
    const name = "Long name ".repeat(12).trim();
    const html = render(scores(1040), [{ ...players[0], name }]);
    expect(html).toContain('aria-live="polite"');
    expect(html).toContain(`title="${name}"`);
    expect(html).toContain("1,040");
    expect(html.match(/<li\b/g)).toHaveLength(1);
    expect(html).toContain("Winner");
  });

  it("keeps disconnected players in the ranked list with their score and label", () => {
    const html = render([{ playerId: "d", score: -1, disconnected: true }, ...scores(-2, -3, -4)]);
    expect(html).toContain('aria-label="Round results"');
    expect(html).toContain('aria-label="Final standings"');
    const rows = html.match(/<li\b.*?<\/li>/gs) ?? [];
    expect(rows).toHaveLength(4);
    expect(rows[0]).toMatch(/P4.*Dev.*-1.*Winner.*Disconnected/);
    expect(html.match(/Disconnected/g)).toHaveLength(1);
  });

  it.each([2, 4])("gives all %i joint winners the same winner badge", (count) => {
    const html = render(count === 2 ? scores(10, 3, 10, 2) : scores(0, 0, 0, 0));
    expect(html).toContain("Tie for first!");
    expect(html.match(/Winner/g)).toHaveLength(count);
    expect(html.match(/<li value="1"/g)).toHaveLength(count);
  });

  it("keeps tied third-place finishers together on the podium", () => {
    const html = render(scores(7, 4, -2, -2));
    expect(html).toContain('data-columns="4"');
    expect(html.match(/<li value="3"/g)).toHaveLength(2);
    expect(html).not.toContain('<li value="4"');
  });

  it("shows the two submitted scores even when a player has left the roster", () => {
    const html = render(scores(0, -100000), players.slice(0, 1));
    expect(html.match(/<li\b/g)).toHaveLength(2);
    expect(html).toContain("Unknown player");
    expect(html).toContain("-100,000");
    expect(html).not.toContain("Kabir");
  });

  it("leaves out the podium when no valid scores are available", () => {
    const html = render([]);
    expect(html).toContain("No results yet");
    expect(html).not.toContain("<ol");
    expect(render(scores(NaN, Infinity))).toBe(html);
  });

  it.each([{ results: [] }, { results: scores(15) }])(
    "exposes a working lobby button for results $results",
    ({ results }) => {
      const onBackToLobby = vi.fn();
      const screen = ResultsScreen({ players, results, onBackToLobby });
      expect(renderToStaticMarkup(screen)).toMatch(
        /<button type="button".*Back to Lobby<\/button>/,
      );
      expect(onBackToLobby).not.toHaveBeenCalled();
      // The repository runs Vitest in Node. Exercise the handler on the actual button element.
      Children.forEach(screen.props.children, (child) => {
        if (isValidElement<{ onClick: () => void }>(child) && child.type === "button") {
          child.props.onClick();
        }
      });
      expect(onBackToLobby).toHaveBeenCalledOnce();
    },
  );
});
