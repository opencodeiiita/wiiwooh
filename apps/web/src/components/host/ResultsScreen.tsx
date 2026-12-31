import { rankResults, type PlayerResult, type RankedResult, type ResultsPlayer } from "./results";

interface ResultsScreenProps {
  players: readonly ResultsPlayer[];
  results: readonly PlayerResult[];
  onBackToLobby: () => void;
}

const SHAPE_CLASSES = ["rounded-full", "[clip-path:polygon(50%_0%,100%_100%,0%_100%)]", "rotate-45", "rounded-sm"];

function SeatBadge({ entry }: { entry: RankedResult }) {
  return (
    <span className="flex shrink-0 items-center gap-3 font-mono font-bold" style={{ color: entry.color }}>
      <span aria-hidden="true" className={`block size-7 ${SHAPE_CLASSES[(entry.seat ?? 1) - 1] ?? "rounded-full"}`} style={{ backgroundColor: entry.color }} />
      {entry.seat ? `P${entry.seat}` : "—"}
    </span>
  );
}

function ScoreCard({ entry, podium }: { entry: RankedResult; podium: boolean }) {
  const winner = entry.rank === 1;
  return (
    <li
      className={`relative min-w-0 overflow-hidden rounded-2xl border bg-[#121526] p-5 md:p-7 ${winner ? "border-2 border-[#5B4BFF]" : "border-[#232842]"} ${podium ? "flex flex-col justify-between gap-5" : "flex flex-wrap items-center gap-x-5 gap-y-3"}`}
      style={{ borderTop: `4px solid ${entry.color}`, minHeight: podium ? (winner ? "19rem" : entry.rank === 2 ? "16rem" : "13rem") : undefined }}
    >
      <div className="flex items-center justify-between gap-4">
        <span aria-label={`Rank ${entry.rank}`} className="font-mono text-3xl font-bold md:text-4xl" style={{ color: entry.color }}>{String(entry.rank).padStart(2, "0")}</span>
        <SeatBadge entry={entry} />
      </div>
      <div className="min-w-0 flex-1">
        <p className="break-words text-xl font-bold text-white md:text-3xl">{entry.name}</p>
        {entry.disconnected && <span className="mt-2 inline-block rounded-md border border-[#EF4444]/40 bg-[#EF4444]/10 px-3 py-1 text-xs font-semibold uppercase text-[#FF7777]">Disconnected</span>}
      </div>
      <div className={podium ? "" : "ml-auto text-right"}>
        <p className="break-all font-mono text-4xl font-bold tabular-nums text-white md:text-5xl">{entry.score.toLocaleString("en-US")}</p>
        <p className="mt-1 text-xs font-semibold tracking-[0.22em] text-[#A1A9BC]">POINTS</p>
      </div>
      {winner && <span className="w-fit rounded-lg bg-[#14D9B5] px-3 py-2 text-xs font-bold uppercase tracking-wide text-[#0D1117]">✓ {entry.disconnected ? "Highest score" : "Winner"}</span>}
    </li>
  );
}

export function ResultsScreen({ players, results, onBackToLobby }: ResultsScreenProps) {
  const ranked = rankResults(players, results);
  const winners = ranked.filter((entry) => entry.rank === 1);
  const heading = winners.length > 1 ? "It's a tie!" : winners.length === 1 ? `${winners[0].name} wins!` : "No results yet";
  const leaders = ranked.slice(0, 3);

  return (
    <main className="min-h-dvh bg-[#0D1117] p-3 font-sans text-[#C5CBDB] md:p-5">
      <section aria-labelledby="results-heading" className="mx-auto flex min-h-[calc(100dvh-1.5rem)] max-w-[1920px] flex-col rounded-3xl border border-[#232842] px-5 py-5 md:min-h-[calc(100dvh-2.5rem)] md:px-10">
        <header className="flex items-center justify-between border-b border-[#232842] pb-4">
          <span className="text-2xl font-bold tracking-tight text-white">wiiwooh</span>
          <span className="font-mono text-xs font-semibold uppercase tracking-widest text-[#52F2D4]">Round complete</span>
        </header>
        <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col justify-center gap-7 py-8">
          <div className="text-center">
            <p className="text-sm font-semibold uppercase tracking-[0.25em] text-[#A1A9BC]">Round results</p>
            <h1 id="results-heading" className="mt-2 break-words text-4xl font-bold text-white md:text-6xl">{heading}</h1>
            {winners.length > 1 && <p className="mt-3 break-words text-[#C5CBDB]">{winners.map((entry) => entry.name).join(" · ")}</p>}
          </div>
          {ranked.length === 0 ? (
            <p className="rounded-2xl border border-[#232842] bg-[#121526] p-10 text-center text-lg">Scores will appear here when a round finishes.</p>
          ) : (
            <>
              <ol aria-label="Top players" className={`mx-auto grid w-full max-w-5xl items-end gap-4 ${leaders.length === 1 ? "max-w-md" : leaders.length === 2 ? "sm:grid-cols-2" : "sm:grid-cols-3"}`}>
                {leaders.map((entry, index) => (
                  <li key={entry.playerId} className={leaders.length === 3 && index === 0 ? "sm:order-2" : leaders.length === 3 && index === 1 ? "sm:order-1" : "sm:order-3"}>
                    <ul className="list-none"><ScoreCard entry={entry} podium /></ul>
                  </li>
                ))}
              </ol>
              {ranked.length > 3 && <ol aria-label="Remaining players" start={4} className="grid gap-3">{ranked.slice(3).map((entry) => <ScoreCard key={entry.playerId} entry={entry} podium={false} />)}</ol>}
            </>
          )}
          <button type="button" onClick={onBackToLobby} className="mx-auto min-h-12 rounded-xl border border-[#8275FF] bg-gradient-to-r from-[#6657FF] to-[#4B3BEB] px-8 py-3 font-semibold text-white transition hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#52F2D4]">← Back to Lobby</button>
        </div>
      </section>
    </main>
  );
}
