import brandIcon from "../../../../../design/logo/prakhar81980/icon-circle.svg";
import { rankResults, type RankedPlayer, type ResultsPlayer, type RoundResult } from "./resultsRanking";
import "./results.css";

type ResultsScreenProps = {
  players: readonly ResultsPlayer[];
  results: readonly RoundResult[];
  onBackToLobby: () => void;
};

const seatColors = ["#38BDF8", "#FB923C", "#4ADE80", "#F472B6"];
const colors: Record<string, string> = { sky: seatColors[0]!, orange: seatColors[1]!, green: seatColors[2]!, pink: seatColors[3]! };
const scoreFormat = new Intl.NumberFormat("en-US");

function identity(entry: RankedPlayer) {
  const color = colors[entry.player.color] ?? (/^#[\da-f]{6}$/i.test(entry.player.color) ? entry.player.color : seatColors[entry.seat % 4]!);
  return { color, seat: entry.seat + 1 };
}

function Shape({ seat }: { seat: number }) {
  return <span className={`results-shape results-shape-${seat}`} aria-hidden="true" />;
}

function Status({ entry }: { entry: RankedPlayer }) {
  return entry.disconnected ? <span className="results-disconnected">! Disconnected</span> : null;
}

function PodiumCard({ entry }: { entry: RankedPlayer }) {
  const { color, seat } = identity(entry);
  return (
    <article className={`results-card results-card-rank-${entry.rank}`} style={{ "--seat-color": color } as React.CSSProperties}>
      <div className="results-card-top">
        <span className="results-rank" aria-label={`Rank ${entry.rank}`}>{String(entry.rank).padStart(2, "0")}</span>
        <Shape seat={seat} />
      </div>
      <p className="results-seat">P{seat}</p>
      <h2 className="results-name">{entry.player.name}</h2>
      <p className="results-score">{scoreFormat.format(entry.score)}</p>
      <p className="results-points">Points</p>
      <div className="results-status">
        {entry.rank === 1 && <span className="results-winner">✓ Winner</span>}
        <Status entry={entry} />
      </div>
    </article>
  );
}

export default function ResultsScreen({ players, results, onBackToLobby }: ResultsScreenProps) {
  const ranked = rankResults(players, results);
  const leaders = ranked.filter(entry => entry.rank === 1);
  const podium = ranked.slice(0, 3);
  const remainder = ranked.slice(3);
  return (
    <main className="results-screen">
      <header className="results-header">
        <div className="results-brand"><img src={brandIcon} alt="" /><span>wiiwooh</span></div>
        <span className="results-round-label">Round complete</span>
      </header>
      <section className="results-content" aria-label="Round results">
        <div className="results-heading">
          <p className="results-eyebrow">Final standings / Party</p>
          <h1>{!leaders.length ? "No scores yet" : leaders.length > 1 ? "It's a tie!" : `${leaders[0]?.player.name} wins!`}</h1>
          {leaders.length > 1 && <p className="results-tie">{leaders.map(entry => entry.player.name).join(" · ")} share first place.</p>}
        </div>
        {!ranked.length ? <div className="results-empty"><p>No completed results were received for this round.</p><p>Return to the lobby to start a new game.</p></div> : (
          <>
            <div className={`results-podium results-count-${podium.length}`}>
              {podium.map(entry => <PodiumCard key={entry.playerId} entry={entry} />)}
            </div>
            {remainder.map(entry => {
              const { color, seat } = identity(entry);
              return (
                <article key={entry.playerId} className="results-row" style={{ "--seat-color": color } as React.CSSProperties}>
                  <span className="results-rank" aria-label={`Rank ${entry.rank}`}>{String(entry.rank).padStart(2, "0")}</span>
                  <Shape seat={seat} /><span className="results-seat">P{seat}</span>
                  <h2 className="results-name">{entry.player.name}</h2>
                  <div className="results-row-status">{entry.rank === 1 && <span className="results-winner">✓ Winner</span>}<Status entry={entry} /></div>
                  <p className="results-score" aria-label={`${scoreFormat.format(entry.score)} points`}>{scoreFormat.format(entry.score)}</p>
                </article>
              );
            })}
          </>
        )}
      </section>
      <footer className="results-footer">
        <button type="button" onClick={onBackToLobby}><span aria-hidden="true">←</span> Back to Lobby</button>
      </footer>
    </main>
  );
}
