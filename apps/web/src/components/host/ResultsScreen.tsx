import { WiiwoohLogoMark } from "../controller/WiiwoohBrand";
import {
  buildResultsHeadline,
  formatRank,
  formatScore,
  rankResults,
  type PlayerShape,
  type RankedResult,
  type ResultEntry,
  type ResultsPlayer,
} from "./resultsUtils";

export type ResultsScreenProps = {
  players: readonly ResultsPlayer[];
  results: readonly ResultEntry[];
  onBackToLobby: () => void;
  onPlayAgain?: () => void;
  subtitle?: string;
  roomCode?: string;
};

function PlayerShapeGlyph({
  shape,
  hex,
  className = "size-6",
}: {
  shape: PlayerShape;
  hex: string;
  className?: string;
}) {
  if (shape === "circle") {
    return (
      <span
        aria-hidden="true"
        className={`inline-block rounded-full ${className}`}
        style={{ backgroundColor: hex }}
      />
    );
  }
  if (shape === "square") {
    return (
      <span
        aria-hidden="true"
        className={`inline-block rounded-[4px] ${className}`}
        style={{ backgroundColor: hex }}
      />
    );
  }
  if (shape === "diamond") {
    return (
      <span
        aria-hidden="true"
        className={`inline-block scale-75 rotate-45 rounded-[3px] ${className}`}
        style={{ backgroundColor: hex }}
      />
    );
  }
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <polygon points="12,3 22,21 2,21" fill={hex} />
    </svg>
  );
}

function DisconnectedBadge() {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-md border border-[#EF4444]/40 bg-[#EF4444]/10 px-2.5 py-1 text-[11px] font-bold tracking-wider text-[#EF4444] uppercase">
      <span
        aria-hidden="true"
        className="grid size-3.5 place-items-center rounded-full border border-[#EF4444] text-[9px] leading-none font-bold"
      >
        !
      </span>
      DISCONNECTED
    </span>
  );
}

function WinnerBadge({ tied }: { tied: boolean }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-md bg-[#14D9B5] px-2.5 py-1 text-[11px] font-bold tracking-wider text-[#0D1117] uppercase">
      <svg viewBox="0 0 16 16" className="size-3.5" fill="none" aria-hidden="true">
        <path
          d="M3.5 8.5L6.5 11.5L12.5 4.5"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      {tied ? "TIED 1ST" : "WINNER"}
    </span>
  );
}

function PodiumCard({
  entry,
  tiedWinner,
  elevated,
  orderClass,
}: {
  entry: RankedResult;
  tiedWinner: boolean;
  elevated: boolean;
  orderClass: string;
}) {
  const { hex, label, shape } = entry.identity;

  return (
    <article
      className={`animate-join relative flex w-full flex-col justify-between overflow-hidden rounded-2xl border bg-[#121526] p-6 transition-transform ${orderClass} ${
        entry.isWinner
          ? "border-[#5B4BFF] shadow-[0_0_32px_rgba(91,75,255,0.28)]"
          : "border-[#232842]"
      } ${elevated ? "md:min-h-[280px]" : "md:min-h-[224px]"}`}
    >
      {/* Top player-colour accent strip */}
      <span
        aria-hidden="true"
        className="absolute inset-x-0 top-0 h-[3px]"
        style={{ backgroundColor: hex }}
      />

      <div className="flex items-start justify-between gap-3">
        <div>
          <span
            className="block font-mono text-2xl font-bold tracking-tight"
            style={{ color: hex }}
          >
            {formatRank(entry.rank)}
          </span>
          <span className="mt-1 block font-mono text-xs font-bold tracking-wider" style={{ color: hex }}>
            {label}
          </span>
        </div>
        <PlayerShapeGlyph shape={shape} hex={hex} className="size-7 shrink-0" />
      </div>

      <div className="my-4">
        <h2 className="truncate text-2xl font-bold tracking-tight text-white md:text-[26px]">
          {entry.name}
        </h2>
        <div
          className={`mt-1 font-mono leading-none font-bold tracking-tight tabular-nums text-white ${
            elevated ? "text-4xl md:text-[42px]" : "text-3xl md:text-[34px]"
          }`}
        >
          {formatScore(entry.score)}
        </div>
        <span className="mt-1.5 block font-mono text-[11px] font-bold tracking-widest text-[#7D859E] uppercase">
          POINTS
        </span>
      </div>

      {(entry.isWinner || entry.disconnected) && (
        <div className="flex flex-wrap items-center gap-2">
          {entry.isWinner && <WinnerBadge tied={tiedWinner} />}
          {entry.disconnected && <DisconnectedBadge />}
        </div>
      )}
    </article>
  );
}

function FourthPlaceRow({ entry }: { entry: RankedResult }) {
  const { hex, label, shape } = entry.identity;

  return (
    <article
      className={`animate-join flex w-full flex-wrap items-center justify-between gap-4 rounded-xl border bg-[#121526] px-6 py-4 ${
        entry.isWinner ? "border-[#5B4BFF]" : "border-[#232842]"
      }`}
    >
      <div className="flex min-w-0 items-center gap-4">
        <span className="font-mono text-xl font-bold tabular-nums" style={{ color: hex }}>
          {formatRank(entry.rank)}
        </span>
        <PlayerShapeGlyph shape={shape} hex={hex} className="size-5 shrink-0" />
        <span className="font-mono text-xs font-bold tracking-wider" style={{ color: hex }}>
          {label}
        </span>
        <span className="truncate text-xl font-bold text-white">{entry.name}</span>
      </div>

      <div className="flex items-center gap-4">
        {entry.isWinner && <WinnerBadge tied={true} />}
        {entry.disconnected && <DisconnectedBadge />}
        <span className="font-mono text-2xl font-bold tabular-nums text-white">
          {formatScore(entry.score)}
        </span>
      </div>
    </article>
  );
}

export function ResultsScreen({
  players,
  results,
  onBackToLobby,
  onPlayAgain,
  subtitle = "ROUND RESULTS",
  roomCode,
}: ResultsScreenProps) {
  const ranked = rankResults(players, results);
  const headline = buildResultsHeadline(ranked);
  const winnerCount = ranked.filter((r) => r.isWinner).length;
  const tiedTop = winnerCount > 1;

  const podium = ranked.slice(0, 3);
  const fourth = ranked[3];

  // Visual podium ordering for 3+ players with a single winner: 2nd on left, 1st in center, 3rd on right
  const podiumOrderClasses =
    podium.length === 3 && winnerCount === 1
      ? ["md:order-2", "md:order-1", "md:order-3"]
      : podium.map(() => "");

  return (
    <main className="flex min-h-screen w-full flex-col justify-between bg-[#0D1117] px-6 py-5 text-white md:px-12 md:py-6">
      <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col">
        {/* Top bar */}
        <header className="flex items-center justify-between border-b border-[#232842] pb-3.5">
          <div className="flex items-center gap-3">
            <WiiwoohLogoMark className="size-9 shrink-0" />
            <span className="text-2xl font-bold tracking-tight text-white">wiiwooh</span>
          </div>

          {roomCode && (
            <div className="flex items-center gap-3 rounded-xl border border-[#232842] bg-[#121526] px-4 py-2">
              <span className="font-mono text-[11px] font-bold tracking-widest text-[#7D859E] uppercase">
                ROOM CODE
              </span>
              <span className="font-mono text-lg font-bold tracking-[0.16em] text-white">
                {roomCode}
              </span>
            </div>
          )}
        </header>

        {/* Headline */}
        <section className="mt-5 text-center md:mt-7">
          <p className="font-mono text-xs font-bold tracking-[0.22em] text-[#7D859E] uppercase">
            {subtitle}
          </p>
          <h1 className="mt-1.5 text-3xl font-bold tracking-tight text-white sm:text-4xl md:text-5xl">
            {headline}
          </h1>
        </section>

        {/* Results body */}
        <section className="my-auto flex w-full flex-col items-center gap-4 py-5 md:py-6">
          {ranked.length === 0 ? (
            <div className="flex w-full max-w-lg flex-col items-center gap-2 rounded-2xl border border-[#232842] bg-[#121526] px-8 py-12 text-center">
              <p className="text-lg font-semibold text-white">Nothing to rank yet</p>
              <p className="text-sm text-[#7D859E]">
                Return to the lobby to pick a game and start a new round.
              </p>
            </div>
          ) : (
            <>
              <div
                className={`grid w-full items-end gap-5 ${
                  podium.length === 1
                    ? "max-w-sm grid-cols-1"
                    : podium.length === 2
                      ? "max-w-2xl grid-cols-1 sm:grid-cols-2"
                      : "max-w-4xl grid-cols-1 md:grid-cols-3"
                }`}
              >
                {podium.map((entry, idx) => (
                  <PodiumCard
                    key={entry.playerId}
                    entry={entry}
                    tiedWinner={tiedTop}
                    elevated={entry.isWinner}
                    orderClass={podiumOrderClasses[idx] ?? ""}
                  />
                ))}
              </div>

              {fourth && (
                <div className="w-full max-w-4xl">
                  <FourthPlaceRow entry={fourth} />
                </div>
              )}
            </>
          )}
        </section>

        {/* Footer actions */}
        <footer className="flex flex-wrap items-center justify-center gap-4 pb-2">
          {onPlayAgain && (
            <button
              type="button"
              onClick={onPlayAgain}
              className="inline-flex min-h-12 cursor-pointer items-center justify-center gap-2.5 rounded-xl bg-gradient-to-b from-[#6657FF] to-[#4B3BEB] px-7 py-3 text-sm font-bold text-white shadow-[0_0_24px_rgba(91,75,255,0.35)] transition hover:brightness-110 focus-visible:outline-2 focus-visible:outline-white"
            >
              <span aria-hidden="true">↻</span>
              Play Again
            </button>
          )}

          <button
            type="button"
            onClick={onBackToLobby}
            className={
              onPlayAgain
                ? "inline-flex min-h-12 cursor-pointer items-center justify-center gap-2.5 rounded-xl border border-[#232842] bg-[#121526] px-7 py-3 text-sm font-bold text-white transition hover:border-[#7D859E] focus-visible:outline-2 focus-visible:outline-white"
                : "inline-flex min-h-12 cursor-pointer items-center justify-center gap-2.5 rounded-xl bg-gradient-to-b from-[#6657FF] to-[#4B3BEB] px-7 py-3 text-sm font-bold text-white shadow-[0_0_24px_rgba(91,75,255,0.35)] transition hover:brightness-110 focus-visible:outline-2 focus-visible:outline-white"
            }
          >
            <span aria-hidden="true">←</span>
            Back to Lobby
          </button>
        </footer>
      </div>
    </main>
  );
}
