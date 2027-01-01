import { useState } from "react";
import ResultsScreen from "../components/host/ResultsScreen";
import type { PlayerResult, ResultsPlayer } from "../components/host/rankResults";
import { PLAYER_HEX } from "../theme/playerColors";

const players: ResultsPlayer[] = [
  { id: "riya", name: "Riya", color: PLAYER_HEX.sky },
  { id: "kabir", name: "Kabir", color: PLAYER_HEX.orange },
  { id: "maya", name: "Maya", color: PLAYER_HEX.green },
  { id: "dev", name: "Dev", color: PLAYER_HEX.pink },
];

function scores(values: number[], disconnected: string[] = []): PlayerResult[] {
  return values.map((score, index) => ({
    playerId: players[index].id,
    score,
    disconnected: disconnected.includes(players[index].id),
  }));
}

const scenarios = [
  { id: "single", label: "Single player", results: scores([640]) },
  { id: "two", label: "Two players", results: scores([730, 1040]) },
  { id: "three", label: "Three players", results: scores([730, 1040, 860]) },
  { id: "four", label: "Four players", results: scores([730, 1040, 860, 420], ["dev"]) },
  { id: "ties", label: "Tied scores", results: scores([950, 750, 750, 400]) },
  { id: "negative", label: "Negative scores", results: scores([120, -30, -80, -10]) },
  {
    id: "disconnected",
    label: "Disconnected",
    results: scores([730, 1040, 860, 420], ["kabir", "dev"]),
  },
  { id: "empty", label: "Empty results", results: [] },
];

export default function DevResultsPage() {
  const params = new URLSearchParams(window.location.search);
  const [scenarioId, setScenarioId] = useState(
    () => scenarios.find((s) => s.id === params.get("scenario"))?.id ?? "four",
  );
  const [inLobby, setInLobby] = useState(false);
  const [replayed, setReplayed] = useState(false);
  const scenario = scenarios.find((s) => s.id === scenarioId) ?? scenarios[0];
  const clean = params.get("clean") === "1";

  return (
    <>
      {!clean && (
        <aside className="flex flex-wrap items-center gap-3 border-b border-[#293149] bg-[#121624] px-4 py-2 text-sm text-white">
          <label className="flex items-center gap-2 font-semibold">
            Results preview
            <select
              value={scenarioId}
              onChange={(event) => {
                setScenarioId(event.target.value);
                setInLobby(false);
                setReplayed(false);
              }}
              className="rounded-lg border border-[#343c58] bg-[#161b2b] px-3 py-1.5 focus-visible:outline-2 focus-visible:outline-[#a69dff]"
            >
              {scenarios.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </select>
          </label>
          {replayed && (
            <span role="status" className="text-[#52f2d4]">
              Play Again triggered
            </span>
          )}
        </aside>
      )}
      {inLobby ? (
        <main className="flex min-h-screen flex-col items-center justify-center gap-4 bg-[#0d1117] text-white">
          <h1 className="text-3xl font-bold">Lobby preview</h1>
          <button
            type="button"
            onClick={() => setInLobby(false)}
            className="rounded-xl bg-[#5141eb] px-5 py-3 focus-visible:outline-2"
          >
            Show results
          </button>
        </main>
      ) : (
        <ResultsScreen
          players={players.slice(0, Math.max(scenario.results.length, 1))}
          results={scenario.results}
          gameName="Fruit Slash"
          mode="Party"
          room={{ code: "W7K9", joinUrl: "https://example.com/play" }}
          onBackToLobby={() => setInLobby(true)}
          onPlayAgain={() => setReplayed(true)}
        />
      )}
    </>
  );
}
