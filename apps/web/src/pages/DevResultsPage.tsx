import { useState } from "react";
import ResultsScreen, {
  type ResultsEntry,
  type ResultsPlayer,
} from "../components/host/ResultsScreen";

type PresetKey = "4p" | "1p" | "tie" | "negative" | "empty";

type Preset = {
  label: string;
  gameLabel: string;
  players: ResultsPlayer[];
  results: ResultsEntry[];
};

const PRESETS: Record<PresetKey, Preset> = {
  "4p": {
    label: "4 Players",
    gameLabel: "FRUIT SLASH / PARTY",
    players: [
      { id: "p1", name: "Riya", color: "sky" },
      { id: "p2", name: "Kabir", color: "orange" },
      { id: "p3", name: "Maya", color: "green" },
      { id: "p4", name: "Dev", color: "pink" },
    ],
    results: [
      { playerId: "p1", score: 730, disconnected: false },
      { playerId: "p2", score: 1040, disconnected: false },
      { playerId: "p3", score: 860, disconnected: false },
      { playerId: "p4", score: 420, disconnected: true },
    ],
  },
  "1p": {
    label: "1 Player",
    gameLabel: "TARGET RUSH / SOLO",
    players: [{ id: "p1", name: "Maya", color: "sky" }],
    results: [{ playerId: "p1", score: 620, disconnected: false }],
  },
  tie: {
    label: "Tie",
    gameLabel: "FRUIT SLASH / PARTY",
    players: [
      { id: "p1", name: "Maya", color: "sky" },
      { id: "p2", name: "Kabir", color: "orange" },
      { id: "p3", name: "Riya", color: "green" },
      { id: "p4", name: "Dev", color: "pink" },
    ],
    results: [
      { playerId: "p1", score: 920, disconnected: false },
      { playerId: "p2", score: 920, disconnected: false },
      { playerId: "p3", score: 610, disconnected: false },
      { playerId: "p4", score: 340, disconnected: true },
    ],
  },
  negative: {
    label: "Negative",
    gameLabel: "FRUIT SLASH / PARTY",
    players: [
      { id: "p1", name: "Riya", color: "sky" },
      { id: "p2", name: "Kabir", color: "orange" },
      { id: "p3", name: "Maya", color: "green" },
    ],
    results: [
      { playerId: "p1", score: -30, disconnected: false },
      { playerId: "p2", score: 40, disconnected: false },
      { playerId: "p3", score: -90, disconnected: true },
    ],
  },
  empty: {
    label: "Empty",
    gameLabel: "TARGET RUSH / PARTY",
    players: [],
    results: [],
  },
};

export default function DevResultsPage() {
  const [preset, setPreset] = useState<PresetKey>("4p");
  const [lastAction, setLastAction] = useState("none");
  const current = PRESETS[preset];

  return (
    <div className="relative pb-12">
      <ResultsScreen
        players={current.players}
        results={current.results}
        gameLabel={current.gameLabel}
        roomCode="W7K9"
        joinUrl="https://192.0.2.10:5173/play?room=W7K9"
        onPlayAgain={() => setLastAction("onPlayAgain()")}
        onBackToLobby={() => setLastAction("onBackToLobby()")}
      />

      {/* Compact Dev Preset Switcher */}
      <div className="fixed bottom-3 left-1/2 z-50 flex -translate-x-1/2 flex-wrap items-center justify-center gap-1.5 rounded-xl border border-[#232842] bg-[#0a0d14]/90 px-3 py-1.5 backdrop-blur">
        {(Object.keys(PRESETS) as PresetKey[]).map((key) => (
          <button
            key={key}
            type="button"
            onClick={() => setPreset(key)}
            className={`rounded-lg px-2.5 py-1 font-mono text-xs font-bold transition-colors ${
              preset === key
                ? "bg-[#5B4BFF] text-white"
                : "bg-[#121526] text-[#7D859E] hover:text-white"
            }`}
          >
            {PRESETS[key].label}
          </button>
        ))}
        <span className="ml-2 font-mono text-xs text-[#14D9B5]">{lastAction}</span>
      </div>
    </div>
  );
}
