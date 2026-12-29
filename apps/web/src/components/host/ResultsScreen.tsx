import { useId } from "react";
import { QRCodeSVG } from "qrcode.react";
import { PLAYER_HEX, type PlayerColor } from "../../theme/playerColors";

export type ResultsPlayer = {
  id: string;
  name: string;
  color: PlayerColor;
};

export type ResultsEntry = {
  playerId: string;
  score: number;
  disconnected?: boolean;
};

export type RankedResult = {
  playerId: string;
  name: string;
  color: PlayerColor;
  seatNumber: number;
  score: number;
  rank: number;
  isWinner: boolean;
  isTied: boolean;
  disconnected: boolean;
};

export type ResultsScreenProps = {
  players: readonly ResultsPlayer[];
  results: readonly ResultsEntry[];
  onBackToLobby: () => void;
  onPlayAgain?: () => void;
  gameLabel?: string;
  roomCode?: string;
  joinUrl?: string;
};

type ShapeKind = "circle" | "triangle" | "diamond" | "square";

const COLOR_SHAPE: Record<PlayerColor, ShapeKind> = {
  sky: "circle",
  orange: "triangle",
  green: "diamond",
  pink: "square",
};

/**
 * Computes sorted leaderboard entries with standard competition ranking (1, 1, 3, 4).
 * Preserves seat order for ties, handles negative scores, and marks disconnected players.
 */
export function rankResults(
  players: readonly ResultsPlayer[],
  results: readonly ResultsEntry[],
): RankedResult[] {
  if (results.length === 0) return [];

  const playerMap = new Map<string, { player: ResultsPlayer; seatNumber: number }>();
  players.forEach((player, idx) => {
    playerMap.set(player.id, { player, seatNumber: idx + 1 });
  });

  const normalized = results.map((entry, idx) => {
    const found = playerMap.get(entry.playerId);
    const score = Number.isFinite(entry.score) ? Math.round(entry.score) : 0;
    return {
      playerId: entry.playerId,
      name: found?.player.name ?? entry.playerId,
      color: found?.player.color ?? ("sky" as PlayerColor),
      seatNumber: found?.seatNumber ?? players.length + idx + 1,
      score,
      disconnected: Boolean(entry.disconnected),
    };
  });

  normalized.sort((a, b) => b.score - a.score || a.seatNumber - b.seatNumber);

  const scoreCounts = new Map<number, number>();
  for (const item of normalized) {
    scoreCounts.set(item.score, (scoreCounts.get(item.score) ?? 0) + 1);
  }

  let currentRank = 1;
  return normalized.map((item, index) => {
    if (index > 0 && item.score < normalized[index - 1].score) {
      currentRank = index + 1;
    }
    return {
      ...item,
      rank: currentRank,
      isWinner: currentRank === 1,
      isTied: (scoreCounts.get(item.score) ?? 0) > 1,
    };
  });
}

/** Builds the headline text from ranked results. */
export function getHeadline(ranked: readonly RankedResult[]): string {
  if (ranked.length === 0) return "Round Complete";
  const winners = ranked.filter((r) => r.isWinner);
  if (winners.length === 1) return `${winners[0].name} wins!`;
  if (winners.length <= 3) return `${winners.map((w) => w.name).join(" & ")} tie!`;
  return "All Tied!";
}

function formatScore(score: number): string {
  return score.toLocaleString("en-US");
}

function formatRank(rank: number): string {
  return String(rank).padStart(2, "0");
}

function HostBrandMark() {
  const uid = useId().replace(/:/g, "");
  const bgId = `rs_bg_${uid}`;
  return (
    <svg viewBox="0 0 36 36" className="size-9 shrink-0" aria-hidden="true">
      <defs>
        <linearGradient id={bgId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#6657FF" />
          <stop offset="100%" stopColor="#4B3BEB" />
        </linearGradient>
      </defs>
      <circle cx="18" cy="18" r="18" fill={`url(#${bgId})`} />
      <rect
        x="12"
        y="9"
        width="12"
        height="18"
        rx="3"
        transform="rotate(18 18 18)"
        fill="none"
        stroke="#FFFFFF"
        strokeWidth="2.2"
      />
      <circle cx="18" cy="18" r="2.2" fill="#14D9B5" />
    </svg>
  );
}

function PlayerShape({ color, size = "md" }: { color: PlayerColor; size?: "sm" | "md" }) {
  const hex = PLAYER_HEX[color] ?? PLAYER_HEX.sky;
  const shape = COLOR_SHAPE[color] ?? "circle";
  const dim = size === "sm" ? "size-4" : "size-7";

  if (shape === "circle") {
    return <span aria-hidden="true" className={`${dim} inline-block rounded-full`} style={{ backgroundColor: hex }} />;
  }
  if (shape === "square") {
    return <span aria-hidden="true" className={`${dim} inline-block rounded-[4px]`} style={{ backgroundColor: hex }} />;
  }
  if (shape === "diamond") {
    const dClass = size === "sm" ? "size-3.5" : "size-6";
    return (
      <span
        aria-hidden="true"
        className={`${dClass} inline-block rotate-45 rounded-[3px]`}
        style={{ backgroundColor: hex }}
      />
    );
  }
  return (
    <svg viewBox="0 0 24 24" className={dim} aria-hidden="true">
      <polygon points="12,3 22,21 2,21" fill={hex} />
    </svg>
  );
}

function DisconnectedBadge() {
  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-lg border border-[#EF4444]/40 bg-[#EF4444]/10 px-2.5 py-1 text-[11px] font-bold tracking-wider text-[#EF4444] uppercase"
      style={{ fontFamily: '"JetBrains Mono", ui-monospace, monospace' }}
    >
      <svg viewBox="0 0 16 16" className="size-3.5 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
        <circle cx="8" cy="8" r="6.5" />
        <line x1="8" y1="4.5" x2="8" y2="8.5" />
        <circle cx="8" cy="11.2" r="0.6" fill="currentColor" />
      </svg>
      DISCONNECTED
    </span>
  );
}

function PodiumCard({
  entry,
  elevated,
}: {
  entry: RankedResult;
  elevated: boolean;
}) {
  const hex = PLAYER_HEX[entry.color] ?? PLAYER_HEX.sky;

  return (
    <article
      className={`animate-join relative flex flex-col justify-between rounded-2xl border bg-[#121526] p-4 transition-all ${
        elevated ? "min-h-[208px] sm:min-h-[224px]" : "min-h-[176px] sm:min-h-[188px]"
      } ${
        entry.isWinner
          ? "border-[#5B4BFF] shadow-[0_0_32px_rgba(91,75,255,0.22)]"
          : "border-[#232842]"
      }`}
    >
      {/* Top Color Accent Bar */}
      <div
        aria-hidden="true"
        className="absolute inset-x-4 top-0 h-1 rounded-b-full"
        style={{ backgroundColor: hex }}
      />

      {/* Rank + Shape */}
      <div className="flex items-start justify-between gap-3 pt-1">
        <span
          className="text-2xl font-bold tracking-tight"
          style={{
            color: hex,
            fontFamily: '"JetBrains Mono", ui-monospace, monospace',
          }}
        >
          {formatRank(entry.rank)}
        </span>
        <PlayerShape color={entry.color} size="md" />
      </div>

      {/* Player Seat + Name + Score */}
      <div className="mt-2.5 flex flex-col gap-0.5">
        <span
          className="text-xs font-bold tracking-widest uppercase"
          style={{
            color: hex,
            fontFamily: '"JetBrains Mono", ui-monospace, monospace',
          }}
        >
          P{entry.seatNumber}
        </span>
        <h2
          className="truncate text-2xl font-bold tracking-tight text-white"
          style={{ fontFamily: '"Plus Jakarta Sans", sans-serif' }}
        >
          {entry.name}
        </h2>
        <div
          className="mt-1 text-4xl font-bold tabular-nums tracking-tight text-white sm:text-[42px]"
          style={{ fontFamily: '"JetBrains Mono", ui-monospace, monospace' }}
        >
          {formatScore(entry.score)}
        </div>
        <span
          className="text-[11px] font-bold tracking-widest text-[#7D859E] uppercase"
          style={{ fontFamily: '"JetBrains Mono", ui-monospace, monospace' }}
        >
          POINTS
        </span>
      </div>

      {/* Winner / Disconnected Status Footer */}
      <div className="mt-3 flex min-h-7 flex-wrap items-center gap-2">
        {entry.isWinner && (
          <span
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#14D9B5] px-2.5 py-1 text-[11px] font-bold tracking-wider text-[#0D1117] uppercase"
            style={{ fontFamily: '"JetBrains Mono", ui-monospace, monospace' }}
          >
            <svg viewBox="0 0 16 16" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden="true">
              <polyline points="3,8.5 6.5,12 13,4.5" />
            </svg>
            {entry.isTied ? "TIED 1ST" : "WINNER"}
          </span>
        )}
        {entry.disconnected && <DisconnectedBadge />}
      </div>
    </article>
  );
}

export default function ResultsScreen({
  players,
  results,
  onBackToLobby,
  onPlayAgain,
  gameLabel = "ROUND RESULTS / PARTY",
  roomCode,
  joinUrl,
}: ResultsScreenProps) {
  const ranked = rankResults(players, results);
  const headline = getHeadline(ranked);

  // Build Olympic podium order: [2nd, 1st, 3rd] for 3+ players, [1st, 2nd] for 2, [1st] for 1
  const topThree = ranked.slice(0, 3);
  const podiumOrder =
    topThree.length === 3 ? [topThree[1], topThree[0], topThree[2]] : topThree;
  const fourth = ranked[3];

  return (
    <div
      className="flex min-h-screen w-full flex-col justify-between bg-[#0D1117] px-6 py-4 text-white sm:px-10 sm:py-5"
      style={{ fontFamily: '"Inter", system-ui, sans-serif' }}
    >
      {/* Top Bar */}
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between border-b border-[#232842] pb-3">
        <div className="flex items-center gap-3">
          <HostBrandMark />
          <span
            className="text-xl font-bold tracking-tight text-white"
            style={{ fontFamily: '"Plus Jakarta Sans", sans-serif' }}
          >
            wiiwooh
          </span>
        </div>

        {roomCode && (
          <div className="flex items-center gap-3 rounded-xl border border-[#232842] bg-[#121526] px-3 py-2">
            {joinUrl && (
              <div className="rounded bg-[#F4F6FA] p-1">
                <QRCodeSVG value={joinUrl} size={36} bgColor="#F4F6FA" level="M" />
              </div>
            )}
            <div className="flex flex-col">
              <span
                className="text-[10px] font-bold tracking-widest text-[#7D859E] uppercase"
                style={{ fontFamily: '"JetBrains Mono", ui-monospace, monospace' }}
              >
                ROOM CODE
              </span>
              <span
                className="text-lg font-bold tracking-[0.18em] text-white"
                style={{ fontFamily: '"JetBrains Mono", ui-monospace, monospace' }}
              >
                {roomCode}
              </span>
            </div>
          </div>
        )}
      </header>

      {/* Main Results Content */}
      <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col items-center justify-center py-3">
        <span
          className="text-xs font-bold tracking-[0.2em] text-[#7D859E] uppercase"
          style={{ fontFamily: '"JetBrains Mono", ui-monospace, monospace' }}
        >
          {gameLabel}
        </span>

        <h1
          className="mt-2 text-center text-4xl font-bold tracking-tight text-white sm:text-5xl"
          style={{ fontFamily: '"Plus Jakarta Sans", sans-serif' }}
        >
          {headline}
        </h1>

        {ranked.length === 0 ? (
          <div className="mt-8 w-full max-w-md rounded-2xl border border-[#232842] bg-[#121526] p-8 text-center">
            <p className="text-base font-medium text-[#C5CBDB]">
              No scores were recorded for this round.
            </p>
          </div>
        ) : (
          <>
            {/* Podium Grid */}
            <div
              className={`mt-5 grid w-full items-end gap-4 sm:gap-5 ${
                podiumOrder.length === 1
                  ? "max-w-xs grid-cols-1"
                  : podiumOrder.length === 2
                    ? "max-w-2xl grid-cols-1 sm:grid-cols-2"
                    : "grid-cols-1 sm:grid-cols-3"
              }`}
            >
              {podiumOrder.map((entry) => (
                <PodiumCard
                  key={entry.playerId}
                  entry={entry}
                  elevated={entry.isWinner && podiumOrder.length > 1}
                />
              ))}
            </div>

            {/* 4th Place Row */}
            {fourth && (
              <div className="animate-join mt-3 flex w-full items-center justify-between gap-4 rounded-2xl border border-[#232842] bg-[#121526] px-5 py-3">
                <div className="flex items-center gap-4">
                  <span
                    className="text-lg font-bold"
                    style={{
                      color: PLAYER_HEX[fourth.color] ?? PLAYER_HEX.pink,
                      fontFamily: '"JetBrains Mono", ui-monospace, monospace',
                    }}
                  >
                    {formatRank(fourth.rank)}
                  </span>
                  <PlayerShape color={fourth.color} size="sm" />
                  <span
                    className="text-xs font-bold tracking-widest uppercase"
                    style={{
                      color: PLAYER_HEX[fourth.color] ?? PLAYER_HEX.pink,
                      fontFamily: '"JetBrains Mono", ui-monospace, monospace',
                    }}
                  >
                    P{fourth.seatNumber}
                  </span>
                  <span
                    className="text-lg font-bold text-white"
                    style={{ fontFamily: '"Plus Jakarta Sans", sans-serif' }}
                  >
                    {fourth.name}
                  </span>
                </div>

                <div className="flex items-center gap-4">
                  {fourth.disconnected && <DisconnectedBadge />}
                  <span
                    className="text-2xl font-bold tabular-nums text-white"
                    style={{ fontFamily: '"JetBrains Mono", ui-monospace, monospace' }}
                  >
                    {formatScore(fourth.score)}
                  </span>
                </div>
              </div>
            )}
          </>
        )}

        {/* Action Buttons */}
        <div className="mt-5 flex flex-wrap items-center justify-center gap-3.5">
          {onPlayAgain && (
            <button
              type="button"
              onClick={onPlayAgain}
              style={{ fontFamily: '"Plus Jakarta Sans", sans-serif' }}
              className="inline-flex min-h-12 items-center gap-2.5 rounded-xl bg-gradient-to-b from-[#6657FF] to-[#4B3BEB] px-6 py-3 text-sm font-bold text-white shadow-[0_0_24px_rgba(91,75,255,0.35)] transition hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              <svg viewBox="0 0 20 20" className="size-4" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <path d="M3 10a7 7 0 1 1 2.05 4.95" />
                <polyline points="3 5 3 10 8 10" />
              </svg>
              Play Again
            </button>
          )}
          <button
            type="button"
            onClick={onBackToLobby}
            style={{ fontFamily: '"Plus Jakarta Sans", sans-serif' }}
            className="inline-flex min-h-12 items-center gap-2.5 rounded-xl border border-[#232842] bg-[#121526] px-6 py-3 text-sm font-bold text-white transition hover:border-[#3A4169] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14D9B5]"
          >
            <svg viewBox="0 0 20 20" className="size-4" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <line x1="16" y1="10" x2="4" y2="10" />
              <polyline points="9 5 4 10 9 15" />
            </svg>
            Back to Lobby
          </button>
        </div>
      </main>

      <div aria-hidden="true" className="h-2" />
    </div>
  );
}
