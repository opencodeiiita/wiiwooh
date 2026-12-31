import { useState } from "react";
import { ResultsScreen } from "../components/host/ResultsScreen";
import type { PlayerResult, ResultsPlayer } from "../components/host/results";

const players: ResultsPlayer[] = [
  { id: "p1", name: "Riya", color: "sky" },
  { id: "p2", name: "Kabir", color: "orange" },
  { id: "p3", name: "Maya", color: "green" },
  { id: "p4", name: "Dev", color: "pink" },
];
const results: PlayerResult[] = [
  { playerId: "p1", score: 730, disconnected: false },
  { playerId: "p2", score: 1040, disconnected: false },
  { playerId: "p3", score: 860, disconnected: false },
  { playerId: "p4", score: 420, disconnected: true },
];
const scenarios = {
  solo: { players: players.slice(0, 1), results: results.slice(0, 1) },
  four: { players, results },
  tie: { players, results: results.map((result, index) => ({ ...result, score: [1040, 1040, -20, -40][index] })) },
  empty: { players, results: [] },
};
type Scenario = keyof typeof scenarios;

export default function DevResultsPage() {
  const requested = new URLSearchParams(window.location.search).get("case");
  const [scenario, setScenario] = useState<Scenario>(requested && Object.hasOwn(scenarios, requested) ? requested as Scenario : "four");
  const [returned, setReturned] = useState(false);
  return (
    <>
      <ResultsScreen {...scenarios[scenario]} onBackToLobby={() => setReturned(true)} />
      <details className="fixed bottom-2 right-2 rounded-lg border border-[#232842] bg-[#121526] p-2 text-white">
        <summary className="cursor-pointer px-2 py-1 text-xs">Dev controls</summary>
        <div className="flex flex-wrap gap-2 p-1">
          {(Object.keys(scenarios) as Scenario[]).map((name) => (
            <button key={name} type="button" aria-pressed={scenario === name} onClick={() => { setScenario(name); setReturned(false); }} className="rounded border border-[#5B4BFF] px-3 py-2 text-sm capitalize aria-pressed:bg-[#5B4BFF]">{name}</button>
          ))}
        </div>
      </details>
      {returned && <p role="status" className="fixed bottom-2 left-2 rounded-lg bg-[#121526] p-3 text-white">onBackToLobby called</p>}
    </>
  );
}
