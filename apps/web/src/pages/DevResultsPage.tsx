import { useState } from "react";
import { ResultsScreen } from "../components/host/ResultsScreen";
import type { ResultEntry, ResultsPlayer } from "../components/host/resultsUtils";

type ScenarioId = "four-players" | "one-player" | "tie-two" | "tie-all" | "negative" | "empty";

type Scenario = {
  id: ScenarioId;
  label: string;
  subtitle: string;
  players: ResultsPlayer[];
  results: ResultEntry[];
};

const ALL_PLAYERS: ResultsPlayer[] = [
  { id: "p1", name: "Riya", color: "sky" },
  { id: "p2", name: "Kabir", color: "orange" },
  { id: "p3", name: "Maya", color: "green" },
  { id: "p4", name: "Dev", color: "pink" },
];

const SCENARIOS: readonly Scenario[] = [
  {
    id: "four-players",
    label: "4 Players",
    subtitle: "FRUIT SLASH / PARTY",
    players: ALL_PLAYERS,
    results: [
      { playerId: "p1", score: 730, disconnected: false },
      { playerId: "p2", score: 1040, disconnected: false },
      { playerId: "p3", score: 860, disconnected: false },
      { playerId: "p4", score: 420, disconnected: true },
    ],
  },
  {
    id: "one-player",
    label: "1 Player",
    subtitle: "TARGET RUSH / PARTY",
    players: [ALL_PLAYERS[1]],
    results: [{ playerId: "p2", score: 620, disconnected: false }],
  },
  {
    id: "tie-two",
    label: "Tie (2-Way)",
    subtitle: "FRUIT SLASH / PARTY",
    players: ALL_PLAYERS,
    results: [
      { playerId: "p1", score: 540, disconnected: false },
      { playerId: "p2", score: 860, disconnected: false },
      { playerId: "p3", score: 860, disconnected: false },
      { playerId: "p4", score: 310, disconnected: true },
    ],
  },
  {
    id: "tie-all",
    label: "Tie (All 4)",
    subtitle: "TARGET RUSH / PARTY",
    players: ALL_PLAYERS,
    results: ALL_PLAYERS.map((p) => ({ playerId: p.id, score: 100, disconnected: false })),
  },
  {
    id: "negative",
    label: "Negative Scores",
    subtitle: "TARGET RUSH / PARTY",
    players: ALL_PLAYERS.slice(0, 3),
    results: [
      { playerId: "p1", score: -45, disconnected: false },
      { playerId: "p2", score: -15, disconnected: false },
      { playerId: "p3", score: -30, disconnected: true },
    ],
  },
  {
    id: "empty",
    label: "Empty Results",
    subtitle: "FRUIT SLASH / PARTY",
    players: ALL_PLAYERS,
    results: [],
  },
];

export default function DevResultsPage() {
  const [scenarioId, setScenarioId] = useState<ScenarioId>("four-players");
  const [lastAction, setLastAction] = useState<string>("none");

  const current = SCENARIOS.find((s) => s.id === scenarioId) ?? SCENARIOS[0];

  return (
    <div className="relative">
      <ResultsScreen
        players={current.players}
        results={current.results}
        subtitle={current.subtitle}
        roomCode="W7K9"
        onPlayAgain={() => setLastAction("onPlayAgain()")}
        onBackToLobby={() => setLastAction("onBackToLobby()")}
      />

      <div className="fixed bottom-3 right-3 z-50 flex max-w-[340px] flex-wrap items-center justify-end gap-1.5 rounded-xl border border-[#232842] bg-[#0a0d14]/95 p-2 backdrop-blur">
        {SCENARIOS.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setScenarioId(item.id)}
            className={`cursor-pointer rounded-lg px-2.5 py-1.5 font-mono text-xs font-bold transition-colors ${
              scenarioId === item.id
                ? "bg-[#5B4BFF] text-white"
                : "bg-[#121526] text-[#7D859E] hover:text-white"
            }`}
          >
            {item.label}
          </button>
        ))}
        <span className="px-2 font-mono text-[11px] text-[#14D9B5]">{lastAction}</span>
      </div>
    </div>
  );
}
