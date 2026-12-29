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
    <svg viewBox="0 0 36 36" className="size-8 shrink-0" aria-hidden="true">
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

function PartyBackdrop() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      {/* Left Party Popper / Confetti Burst */}
      <svg
        viewBox="0 0 320 320"
        className="absolute -left-8 top-12 size-64 opacity-45 sm:left-4 sm:top-14 sm:size-80"
        fill="none"
      >
        <path
          d="M34 270L88 184l48 48-102 38z"
          fill="#5B4BFF"
          fillOpacity="0.35"
          stroke="#A5B4FC"
          strokeOpacity="0.5"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <path d="M52 246l36-22 14 14-38 22z" fill="#FBBF24" fillOpacity="0.55" />
        {/* Confetti ribbons & dots */}
        <path d="M126 168c16-24 42-30 64-18" stroke="#14D9B5" strokeWidth="3.5" strokeLinecap="round" />
        <path d="M112 138c8-28 28-48 56-56" stroke="#FBBF24" strokeWidth="3.5" strokeLinecap="round" />
        <path d="M150 200c24-8 52-2 72 16" stroke="#F472B6" strokeWidth="3.5" strokeLinecap="round" />
        <circle cx="196" cy="112" r="5" fill="#38BDF8" />
        <circle cx="232" cy="158" r="4" fill="#FBBF24" />
        <circle cx="144" cy="86" r="4.5" fill="#4ADE80" />
        <rect x="206" y="72" width="10" height="10" rx="2" transform="rotate(28 206 72)" fill="#FB923C" />
        <rect x="166" y="136" width="9" height="9" rx="2" transform="rotate(-18 166 136)" fill="#F472B6" />
        <polygon points="248,108 256,122 240,122" fill="#14D9B5" />
      </svg>

      {/* Right Party Popper / Confetti Burst */}
      <svg
        viewBox="0 0 320 320"
        className="absolute -right-8 top-12 size-64 -scale-x-100 opacity-45 sm:right-4 sm:top-14 sm:size-80"
        fill="none"
      >
        <path
          d="M34 270L88 184l48 48-102 38z"
          fill="#5B4BFF"
          fillOpacity="0.35"
          stroke="#A5B4FC"
          strokeOpacity="0.5"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <path d="M52 246l36-22 14 14-38 22z" fill="#FBBF24" fillOpacity="0.55" />
        <path d="M126 168c16-24 42-30 64-18" stroke="#38BDF8" strokeWidth="3.5" strokeLinecap="round" />
        <path d="M112 138c8-28 28-48 56-56" stroke="#FB923C" strokeWidth="3.5" strokeLinecap="round" />
        <path d="M150 200c24-8 52-2 72 16" stroke="#4ADE80" strokeWidth="3.5" strokeLinecap="round" />
        <circle cx="196" cy="112" r="5" fill="#F472B6" />
        <circle cx="232" cy="158" r="4" fill="#14D9B5" />
        <circle cx="144" cy="86" r="4.5" fill="#FBBF24" />
        <rect x="206" y="72" width="10" height="10" rx="2" transform="rotate(28 206 72)" fill="#38BDF8" />
        <rect x="166" y="136" width="9" height="9" rx="2" transform="rotate(-18 166 136)" fill="#FBBF24" />
        <polygon points="248,108 256,122 240,122" fill="#F472B6" />
      </svg>
    </div>
  );
}

function WinnerCrown() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute -top-5 left-1/2 -translate-x-1/2 drop-shadow-[0_4px_14px_rgba(251,191,36,0.55)]"
    >
      <svg viewBox="0 0 40 28" className="h-8 w-11">
        <defs>
          <linearGradient id="crown_gold" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#FDE68A" />
            <stop offset="55%" stopColor="#FBBF24" />
            <stop offset="100%" stopColor="#D97706" />
          </linearGradient>
        </defs>
        <path
          d="M4 22L2 8l9.5 6.5L20 3l8.5 11.5L38 8l-2 14H4z"
          fill="url(#crown_gold)"
          stroke="#FEF3C7"
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
        <rect x="4" y="23" width="32" height="3.2" rx="1.6" fill="#F59E0B" />
        <circle cx="20" cy="3" r="2.1" fill="#FEF3C7" />
        <circle cx="2" cy="8" r="1.8" fill="#FEF3C7" />
        <circle cx="38" cy="8" r="1.8" fill="#FEF3C7" />
      </svg>
    </div>
  );
}

function PlayerShape({ color, size = "md" }: { color: PlayerColor; size?: "sm" | "md" }) {
  const hex = PLAYER_HEX[color] ?? PLAYER_HEX.sky;
  const shape = COLOR_SHAPE[color] ?? "circle";
  const dim = size === "sm" ? "size-3.5" : "size-6";

  if (shape === "circle") {
    return <span aria-hidden="true" className={`${dim} inline-block rounded-full shadow-sm`} style={{ backgroundColor: hex }} />;
  }
  if (shape === "square") {
    return <span aria-hidden="true" className={`${dim} inline-block rounded-[4px] shadow-sm`} style={{ backgroundColor: hex }} />;
  }
  if (shape === "diamond") {
    const dClass = size === "sm" ? "size-3" : "size-5";
    return (
      <span
        aria-hidden="true"
        className={`${dClass} inline-block rotate-45 rounded-[3px] shadow-sm`}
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
      className="inline-flex items-center gap-1.5 rounded-lg border border-[#EF4444]/40 bg-[#EF4444]/12 px-2.5 py-1 text-[10px] font-bold tracking-wider text-[#FCA5A5] uppercase"
      style={{ fontFamily: '"JetBrains Mono", ui-monospace, monospace' }}
    >
      <svg viewBox="0 0 16 16" className="size-3 shrink-0 text-[#EF4444]" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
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
      className={`animate-join relative flex flex-col justify-between rounded-2xl border bg-[#121526]/95 p-4 backdrop-blur transition-all sm:p-5 ${
        elevated ? "min-h-[214px] sm:min-h-[232px]" : "min-h-[184px] sm:min-h-[196px]"
      } ${
        entry.isWinner
          ? "border-[#FBBF24]/70 shadow-[0_0_38px_rgba(251,191,36,0.18),0_0_28px_rgba(91,75,255,0.22)]"
          : "border-[#232842]"
      }`}
      style={{
        backgroundImage: entry.isWinner
          ? `radial-gradient(90% 65% at 50% 0%, rgba(251,191,36,0.16), transparent 65%), radial-gradient(80% 55% at 50% 100%, ${hex}1f, transparent 70%)`
          : `radial-gradient(85% 60% at 50% 0%, ${hex}1a, transparent 70%)`,
      }}
    >
      {entry.isWinner && <WinnerCrown />}

      {/* Top Color Accent Bar */}
      <div
        aria-hidden="true"
        className="absolute inset-x-5 top-0 h-1 rounded-b-full"
        style={{ backgroundColor: entry.isWinner ? "#FBBF24" : hex }}
      />

      {/* Rank + Shape */}
      <div className="flex items-center justify-between gap-3 pt-1">
        <span
          className="font-pixel text-base tracking-wider sm:text-lg"
          style={{ color: entry.isWinner ? "#FBBF24" : hex }}
        >
          {formatRank(entry.rank)}
        </span>
        <PlayerShape color={entry.color} size="md" />
      </div>

      {/* Player Seat + Name + Score */}
      <div className="mt-2.5 flex flex-col">
        <div className="flex items-center gap-2">
          <span
            className="text-[11px] font-bold tracking-widest uppercase"
            style={{
              color: hex,
              fontFamily: '"JetBrains Mono", ui-monospace, monospace',
            }}
          >
            P{entry.seatNumber}
          </span>
          <span className="size-1 rounded-full bg-[#232842]" aria-hidden="true" />
          <h2
            className={
              entry.isWinner
                ? "font-pixel truncate text-base tracking-wide text-[#FEF3C7] sm:text-lg"
                : "truncate text-xl font-bold tracking-tight text-white sm:text-2xl"
            }
            style={entry.isWinner ? undefined : { fontFamily: '"Plus Jakarta Sans", sans-serif' }}
          >
            {entry.name}
          </h2>
        </div>

        <div
          className="mt-1.5 text-4xl font-extrabold tabular-nums tracking-tight text-white sm:text-[44px] sm:leading-none"
          style={{
            fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif',
            textShadow: entry.isWinner ? "0 2px 18px rgba(251,191,36,0.28)" : undefined,
          }}
        >
          {formatScore(entry.score)}
        </div>
        <span
          className="mt-1 text-[10px] font-bold tracking-[0.2em] text-[#7D859E] uppercase"
          style={{ fontFamily: '"JetBrains Mono", ui-monospace, monospace' }}
        >
          POINTS
        </span>
      </div>

      {/* Winner / Disconnected Status Footer */}
      <div className="mt-3 flex min-h-6 flex-wrap items-center gap-2">
        {entry.isWinner && (
          <span
            className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-[#FBBF24] to-[#F59E0B] px-2.5 py-1 text-[10px] font-bold tracking-wider text-[#0D1117] uppercase shadow-[0_0_14px_rgba(251,191,36,0.35)]"
            style={{ fontFamily: '"JetBrains Mono", ui-monospace, monospace' }}
          >
            <svg viewBox="0 0 16 16" className="size-3" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true">
              <polyline points="3,8.5 6.5,12 13,4.5" />
            </svg>
            {entry.isTied ? "TIED 1ST" : "CHAMPION"}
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

  const topThree = ranked.slice(0, 3);
  const podiumOrder =
    topThree.length === 3 ? [topThree[1], topThree[0], topThree[2]] : topThree;
  const fourth = ranked[3];

  return (
    <div
      className="relative flex min-h-screen w-full flex-col justify-between overflow-x-hidden bg-[#0D1117] px-6 py-4 text-white sm:px-10 sm:py-5"
      style={{
        fontFamily: '"Inter", system-ui, sans-serif',
        backgroundImage:
          "radial-gradient(60% 45% at 50% 28%, rgba(91,75,255,0.16) 0%, rgba(20,217,181,0.05) 45%, transparent 75%)",
      }}
    >
      <PartyBackdrop />

      {/* Top Bar */}
      <header className="relative z-10 mx-auto flex w-full max-w-6xl items-center justify-between border-b border-[#232842] pb-3">
        <div className="flex items-center gap-3">
          <HostBrandMark />
          <span
            className="font-pixel text-base tracking-wider text-white sm:text-lg"
          >
            wiiwooh
          </span>
        </div>

        {roomCode && (
          <div className="flex items-center gap-3 rounded-xl border border-[#232842] bg-[#121526] px-3 py-1.5">
            {joinUrl && (
              <div className="rounded bg-[#F4F6FA] p-1">
                <QRCodeSVG value={joinUrl} size={32} bgColor="#F4F6FA" level="M" />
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
                className="text-base font-bold tracking-[0.18em] text-white"
                style={{ fontFamily: '"JetBrains Mono", ui-monospace, monospace' }}
              >
                {roomCode}
              </span>
            </div>
          </div>
        )}
      </header>

      {/* Main Results Content */}
      <main className="relative z-10 mx-auto flex w-full max-w-4xl flex-1 flex-col items-center justify-center py-3">
        <span
          className="inline-flex items-center gap-2 rounded-full border border-[#5B4BFF]/35 bg-[#5B4BFF]/12 px-3.5 py-1 text-[11px] font-bold tracking-[0.18em] text-[#C5CBDB] uppercase"
          style={{ fontFamily: '"JetBrains Mono", ui-monospace, monospace' }}
        >
          <span aria-hidden="true" className="size-1.5 rounded-full bg-[#14D9B5] shadow-[0_0_8px_#14D9B5]" />
          {gameLabel}
        </span>

        <h1 className="font-pixel mt-3 bg-gradient-to-b from-[#FEF3C7] via-[#FBBF24] to-[#F59E0B] bg-clip-text text-center text-2xl leading-snug tracking-wide text-transparent drop-shadow-[0_4px_20px_rgba(251,191,36,0.28)] sm:text-4xl">
          {headline}
        </h1>

        {ranked.length === 0 ? (
          <div className="mt-7 w-full max-w-md rounded-2xl border border-[#232842] bg-[#121526] p-8 text-center">
            <p className="text-base font-medium text-[#C5CBDB]">
              No scores were recorded for this round.
            </p>
          </div>
        ) : (
          <>
            {/* Podium Grid */}
            <div
              className={`mt-7 grid w-full items-end gap-4 sm:gap-5 ${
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
              <div className="animate-join mt-3.5 flex w-full items-center justify-between gap-4 rounded-2xl border border-[#232842] bg-[#121526]/95 px-5 py-3">
                <div className="flex items-center gap-3.5">
                  <span
                    className="font-pixel text-sm"
                    style={{ color: PLAYER_HEX[fourth.color] ?? PLAYER_HEX.pink }}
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
                    className="text-2xl font-extrabold tabular-nums text-white"
                    style={{ fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif' }}
                  >
                    {formatScore(fourth.score)}
                  </span>
                </div>
              </div>
            )}
          </>
        )}

        {/* Action Buttons */}
        <div className="mt-5 flex flex-wrap items-center justify-center gap-3.5 pb-10 sm:pb-8">
          {onPlayAgain && (
            <button
              type="button"
              onClick={onPlayAgain}
              style={{ fontFamily: '"Plus Jakarta Sans", sans-serif' }}
              className="inline-flex min-h-12 items-center gap-2.5 rounded-xl bg-gradient-to-b from-[#6657FF] to-[#4B3BEB] px-6 py-2.5 text-sm font-bold text-white shadow-[0_0_24px_rgba(91,75,255,0.35)] transition hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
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
            className="inline-flex min-h-12 items-center gap-2.5 rounded-xl border border-[#232842] bg-[#121526] px-6 py-2.5 text-sm font-bold text-white transition hover:border-[#3A4169] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14D9B5]"
          >
            <svg viewBox="0 0 20 20" className="size-4" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <line x1="16" y1="10" x2="4" y2="10" />
              <polyline points="9 5 4 10 9 15" />
            </svg>
            Back to Lobby
          </button>
        </div>
      </main>
    </div>
  );
}
