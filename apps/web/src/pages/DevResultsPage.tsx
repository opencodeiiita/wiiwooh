import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { ResultsScreen } from "../components/host/ResultsScreen";
import { PLAYER_HEX } from "../theme/playerColors";

const players = [
  { id: "p1", name: "Riya", color: PLAYER_HEX.sky },
  { id: "p2", name: "Kabir", color: PLAYER_HEX.orange },
  { id: "p3", name: "Maya", color: PLAYER_HEX.green },
  { id: "p4", name: "Dev", color: PLAYER_HEX.pink },
];

const presets = [
  { id: "four", label: "4 Players", scores: [730, 1040, 860, 420], offline: "p4" },
  { id: "solo", label: "1 Player", scores: [1240] },
  { id: "duo", label: "2 Players", scores: [350, 920] },
  { id: "three", label: "3 Players", scores: [650, 820, 650] },
  { id: "tie", label: "Tie (1st Place)", scores: [980, 710, 980, 460] },
  { id: "all", label: "All Tied", scores: [750, 750, 750, 750] },
  {
    id: "negative",
    label: "Negative & Disconnected",
    scores: [-60, -10, -125, -40],
    offline: "p4",
  },
  { id: "empty", label: "Empty Results", scores: [] },
];

export default function DevResultsPage() {
  const [params, setParams] = useSearchParams();
  const [returns, setReturns] = useState(0);
  const preset = presets.find(({ id }) => id === params.get("preset")) ?? presets[0];
  const results = preset.scores.map((score, i) => ({
    playerId: players[i].id,
    score,
    disconnected: players[i].id === preset.offline,
  }));

  return (
    <div className="flex h-dvh flex-col">
      {!params.has("clean") && (
        <nav
          aria-label="Results presets"
          className="flex flex-wrap justify-center gap-1 bg-recess py-1"
        >
          {presets.map(({ id, label }) => (
            <button
              key={id}
              type="button"
              aria-pressed={id === preset.id}
              className={`rounded-lg px-1.5 py-1 text-xs font-semibold focus-visible:outline-2 ${id === preset.id ? "bg-[#5B4BFF] text-white" : "bg-pill hover:brightness-110"}`}
              onClick={() => {
                setParams({ preset: id }, { replace: true });
                setReturns(0);
              }}
            >
              {label}
            </button>
          ))}
        </nav>
      )}
      <div className="flex-1" style={{ containerType: "size" }}>
        <ResultsScreen
          key={preset.id}
          players={players.slice(0, results.length)}
          results={results}
          onBackToLobby={() => setReturns((n) => n + 1)}
        />
      </div>
      <div role="status" className="bg-[#14D9B5] text-center text-sm font-bold text-bg">
        {returns > 0 && <p className="py-1">Back to Lobby triggered · {returns}</p>}
      </div>
    </div>
  );
}
