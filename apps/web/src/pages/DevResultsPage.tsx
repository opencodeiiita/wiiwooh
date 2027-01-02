import ResultsScreen from "../components/host/ResultsScreen";

const players = [
  { id: "a", name: "Riya", color: "sky" },
  { id: "b", name: "Kabir", color: "orange" },
  { id: "c", name: "Maya", color: "green" },
  { id: "d", name: "Dev", color: "pink" },
] as const;

const scenarios: Record<string, number[]> = {
  solo: [820],
  four: [730, 1040, 860, 420],
  tie: [630, 980, 980, -20],
  negative: [-40, -70],
  empty: [],
};

export default function DevResultsPage() {
  const key = new URLSearchParams(location.search).get("case") ?? "four";
  const scores = Object.hasOwn(scenarios, key) ? scenarios[key] : scenarios.four;
  return (
    <ResultsScreen
      players={players.slice(0, scores.length)}
      results={scores.map((score, index) => ({
        playerId: players[index].id, score, disconnected: index === 3,
      }))}
      onBackToLobby={() => location.assign("/dev/mock")}
    />
  );
}
