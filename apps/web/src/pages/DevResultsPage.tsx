import { useNavigate, useSearchParams } from "react-router-dom";
import ResultsScreen from "../components/host/ResultsScreen";

const players = [
  { id: "a", name: "Riya", color: "sky" },
  { id: "b", name: "Kabir", color: "orange" },
  { id: "c", name: "Maya", color: "green" },
  { id: "d", name: "Dev", color: "pink" },
] as const;

const cases = {
  four: [730, 1040, 860, 420],
  solo: [1040],
  negative: [-25, -150],
  tie: [860, 1040, 1040],
  empty: [],
};

export default function DevResultsPage() {
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const selected = Object.keys(cases).find(key => key === params.get("case")) ?? "four";
  const scores = cases[selected as keyof typeof cases];

  return (
    <>
      <ResultsScreen
        players={players.slice(0, scores.length)}
        results={scores.map((score, i) => ({ playerId: players[i].id, score, disconnected: i === 3 }))}
        onBackToLobby={() => navigate("/host")}
      />
      <nav className="flex flex-wrap justify-center gap-4 pb-4" aria-label="Preview scenarios">
        {Object.keys(cases).map(key => (
          <button key={key} aria-pressed={selected === key} onClick={() => setParams({ case: key })}
            className="cursor-pointer capitalize aria-pressed:text-accent">{key}</button>
        ))}
      </nav>
    </>
  );
}
