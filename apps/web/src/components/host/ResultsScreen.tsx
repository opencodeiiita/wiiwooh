import { PLAYER_HEX, type PlayerColor } from "../../theme/playerColors";
import "./results.css";

type Props = {
  players: readonly { id: string; name: string; color: PlayerColor }[];
  results: readonly { playerId: string; score: number; disconnected: boolean }[];
  onBackToLobby: () => void;
};

export default function ResultsScreen({ players, results, onBackToLobby }: Props) {
  const sorted = players.flatMap((player, index) => {
    const result = results.find(row => row.playerId === player.id);
    return result ? [{ ...player, ...result, slot: index + 1 }] : [];
  }).sort((a, b) => b.score - a.score);

  const tied = sorted.length > 1 && sorted[0].score === sorted[1].score;
  const title = !sorted.length ? "No results yet" : tied ? "It's a tie!" : sorted[0].name + " wins!";

  return (
    <main className="round-results">
      <header><span aria-hidden="true">◆</span> wiiwooh</header>
      <section aria-labelledby="results-title">
        <p className="text-muted text-center tracking-[.2em] text-sm font-bold">ROUND RESULTS</p>
        <h1 id="results-title">{title}</h1>
        <ol aria-label="Final standings">
          {sorted.map(({ id, name, color, slot, disconnected, score }) => {
            // Competition ranking skips places after a tie, e.g. 1, 1, 3.
            const rank = sorted.findIndex(row => row.score === score) + 1;
            return (
              <li key={id} className="animate-join" data-rank={rank}>
                <div className="place" style={{ color: PLAYER_HEX[color] }}>
                  <span aria-label={`Rank ${rank}`}>0{rank}</span>
                  <span aria-hidden="true">{{ sky: "●", orange: "▲", green: "◆", pink: "■" }[color]}</span>
                </div>
                <span className="font-mono font-bold" style={{ color: PLAYER_HEX[color] }}>P{slot}</span>
                <h2>{name}</h2>
                <div className="score">{score.toLocaleString("en-US")} <small>Points</small></div>
                <div className="badges">
                  {rank === 1 && <span className="bg-teal-400 text-bg">✓ {tied ? "Joint winner" : "Winner"}</span>}
                  {disconnected && <span className="bg-bg text-red-300">Disconnected</span>}
                </div>
              </li>
            );
          })}
        </ol>
        <button type="button" onClick={onBackToLobby}>← Back to Lobby</button>
      </section>
    </main>
  );
}
