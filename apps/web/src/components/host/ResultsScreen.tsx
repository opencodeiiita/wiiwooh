import { PLAYER_HEX, type PlayerColor } from "../../theme/playerColors";
import "./ResultsScreen.css";

type ResultsProps = {
  players: readonly { id: string; name: string; color: PlayerColor }[];
  results: readonly { playerId: string; score: number; disconnected: boolean }[];
  onBackToLobby: () => void;
};

const points = new Intl.NumberFormat("en-US");

export default function ResultsScreen({ players, results, onBackToLobby }: ResultsProps) {
  const standings = players.flatMap((player, index) => {
    const result = results.find(({ playerId }) => playerId === player.id);
    return result ? [{ ...player, ...result, slot: index + 1 }] : [];
  }).sort((a, b) => b.score - a.score);

  const tied = standings.length > 1 && standings[0].score === standings[1].score;
  const headline = !standings.length ? "No results yet" : tied ? "It’s a tie!" : standings[0].name + " wins!";

  return (
    <main className="results-screen">
      <header className="flex items-center gap-2 border-b border-white/10 pb-4 text-2xl font-bold tracking-tight">
        <span aria-hidden="true" className="grid size-9 place-items-center rounded-full bg-indigo-600">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor">
            <rect x="8" y="4" width="8" height="16" rx="2" transform="rotate(22 12 12)" fill="#101327" />
            <path d="M5 4Q1 7 2 13M19 20Q23 17 22 11" stroke="#52ffda" strokeWidth="1.6" />
            <circle cx="10" cy="16" r="0.6" />
          </svg>
        </span>
        wiiwooh
      </header>
      <section className="my-auto py-6 text-center" aria-labelledby="round-title">
        <p className="text-sm font-bold tracking-[.2em] text-muted uppercase">Round results</p>
        <h1 id="round-title" className="mt-2 mb-8 text-4xl font-bold wrap-anywhere sm:text-6xl">{headline}</h1>
        {standings.length === 0 ? (
          <p className="my-12 text-muted">No scores were recorded for this round.</p>
        ) : (
          <ol className="standings" aria-label="Final standings">
            {standings.map(({ id, score, color, name, slot, disconnected }, index) => {
              // Competition ranking skips the places occupied by a tie.
              const rank = standings.findIndex((entry) => entry.score === score) + 1;
              const compact = index === 3 && rank === 4;
              return (
                <li key={id} className="score-card animate-join" data-rank={rank}
                  data-compact={compact} style={{ color: PLAYER_HEX[color] }}>
                  <span className="font-mono text-2xl font-bold">
                    <span className="sr-only">Rank </span>0{rank}
                  </span>
                  <span aria-hidden="true" className="player-mark" data-color={color} />
                  <span className="font-mono text-base font-bold">P{slot}</span>
                  <h2 className="text-2xl font-bold wrap-anywhere text-white sm:text-3xl">{name}</h2>
                  <p className="score-value font-mono font-bold text-white">
                    {points.format(score)}
                    <span className={compact ? "sr-only" : "block font-sans text-xs tracking-widest text-muted uppercase"}> points</span>
                  </p>
                  {(rank === 1 || disconnected) && (
                    <div className="score-status flex flex-wrap gap-2 text-xs font-bold uppercase">
                      {rank === 1 && <span className="rounded-md bg-teal-400 px-3 py-2 text-black">✓ Winner</span>}
                      {disconnected && <span className="rounded-md border border-white/10 bg-black/30 px-2 py-2 text-red-400">⚠ Disconnected</span>}
                    </div>
                  )}
                </li>
              );
            })}
          </ol>
        )}
        <button type="button" onClick={onBackToLobby}
          className="mt-7 cursor-pointer rounded-xl border border-indigo-400 bg-linear-to-b from-indigo-500 to-indigo-700 px-8 py-3 text-lg font-bold text-white hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-4">
          <span aria-hidden="true" className="mr-4">←</span>Back to Lobby
        </button>
      </section>
    </main>
  );
}
