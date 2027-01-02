import { useState } from "react";
import ResultsScreen from "../components/host/ResultsScreen";
import type { ResultsPlayer, RoundResult } from "../components/host/resultsRanking";

const players: ResultsPlayer[] = [
  { id: "1", name: "Riya", color: "sky" },
  { id: "2", name: "Kabir", color: "orange" },
  { id: "3", name: "Maya", color: "green" },
  { id: "4", name: "Dev", color: "pink" },
];
const scores = (values: number[]): RoundResult[] => values.map((score, index) => ({
  playerId: String(index + 1), score, disconnected: index === 3,
}));
const cases = {
  four: scores([730, 1040, 860, 420]),
  one: scores([730]),
  two: scores([-20, -5]),
  tie: scores([1040, 1040, 860, -20]),
  allTie: scores([0, 0, 0, 0]),
  empty: [],
};
type Scenario = keyof typeof cases;
export default function DevResultsPage() {
  const [scenario, setScenario] = useState<Scenario>("four");
  const [back, setBack] = useState(false);
  return (
    <div>
      <nav aria-label="Preview scenarios" className="flex flex-wrap items-center gap-2 bg-bg p-2 text-sm">
        {(Object.keys(cases) as Scenario[]).map(key => (
          <button key={key} type="button" aria-pressed={scenario === key} className={`rounded px-3 py-1.5 ${scenario === key ? "bg-accent text-bg" : "bg-surface"}`}
            onClick={() => { setScenario(key); setBack(false); }}>{key}</button>
        ))}
      </nav>
      {back ? <div className="p-6 text-center"><p>Back to lobby callback fired.</p><button className="mt-3 rounded bg-accent px-4 py-2 text-bg" onClick={() => setBack(false)}>Return to preview</button></div> :
        <ResultsScreen players={players} results={cases[scenario]} onBackToLobby={() => setBack(true)} />}
    </div>
  );
}
