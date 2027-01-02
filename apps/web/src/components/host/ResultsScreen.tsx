import type { CSSProperties } from "react";
import hostIcon from "../../../../../design/logo/prakhar81980/icon-circle.svg";
import { rankResults, type Player, type Result, type Standing } from "./resultsRanking";
import "./ResultsScreen.css";

export type ResultsScreenProps = {
  players: Player[];
  results: Result[];
  onBackToLobby: () => void;
};

const points = new Intl.NumberFormat("en-US", {
  maximumSignificantDigits: 21,
  signDisplay: "negative",
});

function ScoreCard({ standing }: { standing: Standing }) {
  const { rank, name, color, score, seat, disconnected } = standing;
  const fullScore = points.format(score);
  const formatted = fullScore.length > 9 ? score.toExponential(2) : fullScore;

  return (
    <li
      value={rank}
      className="result-card"
      data-seat={seat}
      data-disconnected={disconnected || undefined}
      style={{ "--player": color } as CSSProperties}
    >
      <span className="result-rank">
        <span className="sr-only">Rank </span>
        {String(rank).padStart(2, "0")}
      </span>
      <span className="result-shape" aria-hidden="true" />
      <span className="result-seat">{seat ? `P${seat}` : "P?"}</span>
      <bdi className="result-name" title={name}>
        {name}
      </bdi>
      <span
        className="result-score"
        title={fullScore}
        data-long={formatted.length > 6 || undefined}
      >
        {formatted}
      </span>
      <span className="result-unit">{Math.abs(score) === 1 ? "Point" : "Points"}</span>
      {rank === 1 && (
        <span className="result-winner">
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinejoin="round"
          >
            <path d="m3 6 5 5 4-7 4 7 5-5-2 11H5ZM6 20h12" />
          </svg>
          Winner
        </span>
      )}
      {disconnected && (
        <span className="result-offline">
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          >
            <circle cx="12" cy="12" r="10" />
            <path d="M12 6v8m0 2v2" />
          </svg>
          Disconnected
        </span>
      )}
    </li>
  );
}

export function ResultsScreen({ players, results, onBackToLobby }: ResultsScreenProps) {
  const standings = rankResults(players, results);
  const count = standings.length;
  const tied = standings[1]?.rank === 1;
  const columns = standings.filter(({ rank }) => rank <= 3).length;

  return (
    <main className="results-screen" aria-label="Round results">
      <header className="results-header">
        <img src={hostIcon} alt="" />
        Results
        <span className="results-status">Round complete</span>
      </header>
      {count ? (
        <>
          <div className="results-title">
            <p>
              Final standings &nbsp;/&nbsp; {count} {count === 1 ? "player" : "players"}
            </p>
            <h1 aria-live="polite">
              {tied ? (
                "Tie for first!"
              ) : (
                <>
                  <bdi title={standings[0].name}>{standings[0].name}</bdi> wins!
                </>
              )}
            </h1>
          </div>
          <ol
            aria-label="Final standings"
            role="list"
            className="results-podium"
            data-columns={columns}
            data-centered={(columns === 3 && !tied) || undefined}
          >
            {standings.map((standing) => (
              <ScoreCard key={standing.playerId} standing={standing} />
            ))}
          </ol>
        </>
      ) : (
        <div className="results-empty">
          <svg
            aria-hidden="true"
            viewBox="0 0 48 48"
            fill="none"
            stroke="currentColor"
            strokeWidth="3"
            strokeLinejoin="round"
          >
            <path d="M5 39V21h12v18m0 0V9h14v30m0 0V27h12v12M2 39h44" />
          </svg>
          <h1>No results yet</h1>
          <p>There are no scores for this round.</p>
        </div>
      )}
      <button type="button" className="results-back" onClick={onBackToLobby}>
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M21 12H3m8-8-8 8 8 8" />
        </svg>
        Back to Lobby
      </button>
    </main>
  );
}
