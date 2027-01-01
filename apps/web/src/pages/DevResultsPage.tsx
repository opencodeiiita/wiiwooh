import { useSearchParams } from "react-router-dom";
import ResultsScreen from "../components/host/ResultsScreen";

const PLAYERS = [
  { id: "p1", name: "Riya", color: "sky" as const },
  { id: "p2", name: "Kabir", color: "orange" as const },
  { id: "p3", name: "Maya", color: "green" as const },
  { id: "p4", name: "Dev", color: "pink" as const },
];
const result = (playerId: string, score: number, disconnected = false) => ({ playerId, score, disconnected });

const CASES = {
  four: [result("p1", 730), result("p2", 1040), result("p3", 860), result("p4", 420, true)],
  one: [result("p1", 730)],
  tie: [result("p1", 860), result("p2", 860), result("p3", 500), result("p4", 120)],
  negative: [result("p1", -20), result("p2", 0), result("p3", -150, true)],
  empty: [],
};

export default function DevResultsPage() {
  const [params, setParams] = useSearchParams();
  const requested = params.get("case") ?? "";
  const name = Object.hasOwn(CASES, requested) ? (requested as keyof typeof CASES) : "four";

  return (
    <>
      <nav className="fixed left-2 top-2 flex gap-2 text-xs">
        {Object.keys(CASES).map((key) => (
          <button key={key} type="button" onClick={() => setParams({ case: key })}
            className={`cursor-pointer rounded px-2 py-1 ${key === name ? "bg-accent text-bg" : "bg-pill"}`}>
            {key}
          </button>
        ))}
      </nav>
      <ResultsScreen players={PLAYERS} results={CASES[name]} onBackToLobby={() => alert("Back to lobby")} />
    </>
  );
}
