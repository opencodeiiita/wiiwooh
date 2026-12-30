import { useState } from "react";
import { useNavigate } from "react-router-dom";
import ResultsScreen, {
  type ResultsPlayer,
  type PlayerResult,
} from "../components/host/ResultsScreen";

type Scenario = {
  label: string;
  players: ResultsPlayer[];
  results: PlayerResult[];
};

const SCENARIOS: Scenario[] = [
  {
    label: "1 Player",
    players: [
      { id: "p1", name: "Alex Morgan", color: "sky" },
    ],
    results: [
      { playerId: "p1", score: 1250, disconnected: false },
    ],
  },
  {
    label: "4 Players",
    players: [
      { id: "p1", name: "Alex Morgan", color: "sky" },
      { id: "p2", name: "Jordan Lee", color: "orange" },
      { id: "p3", name: "Sam Taylor", color: "green" },
      { id: "p4", name: "Riley Chen", color: "pink" },
    ],
    results: [
      { playerId: "p1", score: 2450, disconnected: false },
      { playerId: "p2", score: 1820, disconnected: false },
      { playerId: "p3", score: 1360, disconnected: false },
      { playerId: "p4", score: 920, disconnected: false },
    ],
  },
  {
    label: "Tie",
    players: [
      { id: "p1", name: "Alex Morgan", color: "sky" },
      { id: "p2", name: "Jordan Lee", color: "orange" },
      { id: "p3", name: "Sam Taylor", color: "green" },
      { id: "p4", name: "Riley Chen", color: "pink" },
    ],
    results: [
      { playerId: "p1", score: 2100, disconnected: false },
      { playerId: "p2", score: 2100, disconnected: false },
      { playerId: "p3", score: 1450, disconnected: false },
      { playerId: "p4", score: 900, disconnected: false },
    ],
  },
  {
    label: "Edge Cases",
    players: [
      { id: "p1", name: "Alex Morgan", color: "sky" },
      { id: "p2", name: "Jordan Lee", color: "orange" },
      { id: "p3", name: "Sam Taylor", color: "green" },
    ],
    results: [
      { playerId: "p1", score: -120, disconnected: false },
      { playerId: "p2", score: -450, disconnected: true },
      { playerId: "p3", score: -800, disconnected: false },
    ],
  },
  {
    label: "Empty",
    players: [],
    results: [],
  },
];

export default function DevResultsPage() {
  const [activeScenario, setActiveScenario] = useState(1);
  const navigate = useNavigate();
  const scenario = SCENARIOS[activeScenario];

  return (
    <div className="min-h-screen bg-[#080A10]">
      <div className="sticky top-0 z-50 flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-[#080A10]/95 px-4 py-3 backdrop-blur sm:px-8">
        <div>
          <p className="font-mono text-xs font-bold tracking-widest text-[#52F2D4]">
            WIIWOOH / DEVELOPMENT
          </p>
          <p className="mt-1 text-xs text-[#7D859E]">
            Results screen preview · Issue #153
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {SCENARIOS.map((item, index) => (
            <button
              key={item.label}
              type="button"
              onClick={() => setActiveScenario(index)}
              aria-pressed={activeScenario === index}
              className={`rounded-lg border px-3 py-2 text-xs font-semibold transition ${
                activeScenario === index
                  ? "border-[#5B4BFF] bg-[#5B4BFF]/20 text-white"
                  : "border-[#232842] bg-[#121526] text-[#7D859E] hover:border-[#7D859E] hover:text-white"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      <ResultsScreen
        players={scenario.players}
        results={scenario.results}
        onBackToLobby={() => navigate("/host")}
      />
    </div>
  );
}