import { useState } from "react";
import ResultsScreen from "../components/host/ResultsScreen";
import type { PlayerResult, ResultsPlayer } from "../components/host/ResultsScreen";

const PLAYERS: ResultsPlayer[] = [
  { id: "p1", name: "Riya", color: "#38BDF8" },
  { id: "p2", name: "Kabir", color: "#FB923C" },
  { id: "p3", name: "Maya", color: "#4ADE80" },
  { id: "p4", name: "Dev", color: "#F472B6" },
];

type Scenario = {
  key: string;
  label: string;
  players: ResultsPlayer[];
  results: PlayerResult[];
};

const SCENARIOS: Scenario[] = [
  {
    key: "four",
    label: "4 players",
    players: PLAYERS,
    results: [
      { playerId: "p1", score: 730, disconnected: false },
      { playerId: "p2", score: 1040, disconnected: false },
      { playerId: "p3", score: 860, disconnected: false },
      { playerId: "p4", score: 420, disconnected: true },
    ],
  },
  {
    key: "one",
    label: "1 player",
    players: [PLAYERS[1]],
    results: [{ playerId: "p2", score: 1040, disconnected: false }],
  },
  {
    key: "tie",
    label: "Tie for first",
    players: PLAYERS.slice(0, 3),
    results: [
      { playerId: "p1", score: 640, disconnected: false },
      { playerId: "p2", score: 640, disconnected: false },
      { playerId: "p3", score: 310, disconnected: true },
    ],
  },
  {
    key: "negative",
    label: "Negative scores",
    players: PLAYERS.slice(0, 3),
    results: [
      { playerId: "p1", score: -120, disconnected: false },
      { playerId: "p2", score: 45, disconnected: false },
      { playerId: "p3", score: -120, disconnected: false },
    ],
  },
  {
    key: "empty",
    label: "No results",
    players: PLAYERS.slice(0, 2),
    results: [],
  },
];

const initialScenario = () => {
  const fromQuery = new URLSearchParams(window.location.search).get("state");
  return SCENARIOS.some((item) => item.key === fromQuery) ? (fromQuery as string) : SCENARIOS[0].key;
};

export default function DevResultsPage() {
  const [active, setActive] = useState(initialScenario);
  const [lobbyHits, setLobbyHits] = useState(0);
  const scenario = SCENARIOS.find((item) => item.key === active) ?? SCENARIOS[0];

  return (
    <div className="min-h-screen">
      <div className="flex flex-wrap items-center gap-2 border-b border-[#232842] bg-[#121624] px-6 py-3">
        <span className="mr-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-muted">Dev preview</span>
        {SCENARIOS.map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => setActive(item.key)}
            className={[
              "rounded-full px-4 py-1.5 text-xs font-semibold transition",
              item.key === active
                ? "bg-accent text-ink"
                : "border border-[#232842] bg-[#161b2b] text-muted hover:text-ink",
            ].join(" ")}
          >
            {item.label}
          </button>
        ))}
        <span className="ml-auto text-xs text-muted">
          Back to Lobby pressed {lobbyHits} {lobbyHits === 1 ? "time" : "times"}
        </span>
      </div>

      <ResultsScreen
        key={scenario.key}
        players={scenario.players}
        results={scenario.results}
        modeLabel="Fruit Slash / Party"
        roomCode="W7K9"
        joinUrl={`${window.location.origin}/play?room=W7K9`}
        onBackToLobby={() => setLobbyHits((hits) => hits + 1)}
        onPlayAgain={() => setActive(SCENARIOS[0].key)}
      />
    </div>
  );
}
