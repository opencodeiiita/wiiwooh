
import ResultsScreen from "../components/host/ResultsScreen";

const players = [
  { id: "1", name: "Kabir", color: "#ff963d" },
];

const results = [
  { playerId: "1", score: 500, disconnected: false },
];

export default function DevResultsPage() {
  return (
    <ResultsScreen
      players={players}
      results={results}
      onBackToLobby={() => {
        window.location.href = "/host";
      }}
    />
  );
}
