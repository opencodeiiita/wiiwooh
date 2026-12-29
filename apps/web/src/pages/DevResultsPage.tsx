import { useState } from "react";
import ResultsScreen from "../components/host/ResultsScreen";
import type {
  PlayerResult,
  ResultPlayer,
} from "../components/host/ranking";

const players: ResultPlayer[] = [
  { id: "p1", name: "Asha", color: "#38b6ff" },
  { id: "p2", name: "Bala", color: "#ff9f43" },
  { id: "p3", name: "Chitra", color: "#2ee6c8" },
  { id: "p4", name: "Dev", color: "#ff5c8a" },
];

const scenarios: Record<string, { label: string; results: PlayerResult[] }> = {
  four: {
    label: "4 players",
    results: [
      { playerId: "p1", score: 820 },
      { playerId: "p2", score: 1240 },
      { playerId: "p3", score: 640 },
      { playerId: "p4", score: 310, disconnected: true },
    ],
  },
  one: {
    label: "1 player",
    results: [{ playerId: "p1", score: 1240 }],
  },
  tie: {
    label: "Tie",
    results: [
      { playerId: "p1", score: 1240 },
      { playerId: "p2", score: 1240 },
      { playerId: "p3", score: 640 },
      { playerId: "p4", score: 310, disconnected: true },
    ],
  },
  empty: { label: "Empty", results: [] },
};

type ScenarioKey = keyof typeof scenarios;

/**
 * Dev-only preview for the host ResultsScreen (#153). Pick a scenario
 * with the buttons below, or deep-link one with ?scenario=one|tie|empty
 * so screenshots show exactly one state.
 */
export default function DevResultsPage() {
  const initial = new URLSearchParams(window.location.search).get("scenario");
  const [scenario, setScenario] = useState<ScenarioKey>(
    initial && initial in scenarios ? (initial as ScenarioKey) : "four",
  );
  const [lobbyClicks, setLobbyClicks] = useState(0);

  return (
    <div className="flex min-h-screen flex-col bg-bg">
      <div className="flex-1">
        <ResultsScreen
          key={scenario}
          players={players}
          results={scenarios[scenario].results}
          onBackToLobby={() => setLobbyClicks((count) => count + 1)}
        />
      </div>
      <footer className="flex flex-wrap items-center justify-center gap-2 border-t border-line bg-recess px-4 py-3 font-mono text-xs text-muted">
        <span>DEV /dev/results</span>
        {(Object.keys(scenarios) as ScenarioKey[]).map((key) => (
          <button
            key={key}
            type="button"
            aria-pressed={scenario === key}
            onClick={() => setScenario(key)}
            className={`rounded-full border px-3 py-1 ${
              scenario === key
                ? "border-accent text-ink"
                : "border-line hover:text-ink"
            }`}
          >
            {scenarios[key].label}
          </button>
        ))}
        <span>Back to Lobby clicks: {lobbyClicks}</span>
      </footer>
    </div>
  );
}
