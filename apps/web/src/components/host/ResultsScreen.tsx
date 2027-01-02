import type { CSSProperties } from "react";
import { QRCodeSVG } from "qrcode.react";
import { WiiwoohLogoMark } from "../controller/WiiwoohBrand";

export type ResultsPlayer = {
  id: string;
  name: string;
  color: string;
};

export type PlayerResult = {
  playerId: string;
  score: number;
  disconnected: boolean;
};

type ResultsScreenProps = {
  players: ResultsPlayer[];
  results: PlayerResult[];
  onBackToLobby: () => void;
  /** Small line above the headline, e.g. "Fruit Slash / Party". */
  modeLabel?: string;
  /** Optional rematch action; the button is hidden when it is not given. */
  onPlayAgain?: () => void;
  /** Optional room code shown in the header chip. */
  roomCode?: string;
  /** Optional join URL for the header QR code; the QR is hidden without it. */
  joinUrl?: string;
};

type Row = {
  player: ResultsPlayer;
  score: number;
  disconnected: boolean;
  rank: number;
  seat: number;
};

// Seat identity comes from the seat index, not from the colour, so a player is
// recognisable without relying on colour alone.
const SEAT_COLORS = ["#38BDF8", "#FB923C", "#4ADE80", "#F472B6"];

const SEAT_LABELS = ["P1", "P2", "P3", "P4"];

function seatOf(index: number) {
  return ((index % SEAT_LABELS.length) + SEAT_LABELS.length) % SEAT_LABELS.length;
}

function Shape({ seat, color }: { seat: number; color: string }) {
  const common: CSSProperties = { backgroundColor: color };
  switch (seat) {
    case 0:
      return <span className="inline-block h-5 w-5 rounded-full" style={common} aria-hidden />;
    case 1:
      return (
        <span
          className="inline-block h-0 w-0"
          style={{
            borderLeft: "10px solid transparent",
            borderRight: "10px solid transparent",
            borderBottom: `18px solid ${color}`,
          }}
          aria-hidden
        />
      );
    case 2:
      return <span className="inline-block h-[18px] w-[18px] rotate-45" style={common} aria-hidden />;
    default:
      return <span className="inline-block h-[18px] w-[18px] rounded-[3px]" style={common} aria-hidden />;
  }
}

function formatScore(score: number) {
  const safe = Number.isFinite(score) ? Math.trunc(score) : 0;
  return safe.toLocaleString("en-US");
}

/**
 * Sort by score and give equal scores the same rank (1, 1, 3). Players whose
 * result row is missing still appear, at the bottom, with a score of 0, so a
 * dropped result never hides a player from the host.
 */
export function rankResults(players: ResultsPlayer[], results: PlayerResult[]): Row[] {
  const byPlayer = new Map<string, PlayerResult>();
  for (const result of results ?? []) {
    if (!result || typeof result.playerId !== "string") continue;
    byPlayer.set(result.playerId, result);
  }

  const rows = (players ?? [])
    .filter((player): player is ResultsPlayer => Boolean(player) && typeof player.id === "string")
    .map((player, index) => {
      const result = byPlayer.get(player.id);
      return {
        player,
        score: Number.isFinite(result?.score) ? Math.trunc(result!.score) : 0,
        disconnected: Boolean(result?.disconnected),
        seat: seatOf(index),
        rank: 0,
      };
    });

  rows.sort((a, b) => b.score - a.score || a.player.name.localeCompare(b.player.name));

  let previousScore: number | null = null;
  let previousRank = 0;
  rows.forEach((row, index) => {
    if (previousScore !== null && row.score === previousScore) {
      row.rank = previousRank;
    } else {
      row.rank = index + 1;
      previousRank = row.rank;
      previousScore = row.score;
    }
  });

  return rows;
}

function DisconnectedChip() {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-[#EF4444]/50 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#EF4444]">
      <span className="inline-block h-1.5 w-1.5 rounded-full bg-[#EF4444]" aria-hidden />
      Disconnected
    </span>
  );
}

function WinnerChip() {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#14D9B5] px-3 py-1 text-[11px] font-bold uppercase tracking-[0.12em] text-[#062a24]">
      <svg viewBox="0 0 16 16" className="h-3 w-3" fill="none" aria-hidden>
        <path d="M3 8.5l3.2 3.2L13 5" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      Winner
    </span>
  );
}

function PodiumCard({ row, champion }: { row: Row; champion: boolean }) {
  const color = row.player.color || SEAT_COLORS[row.seat];
  return (
    <div
      className={[
        "relative flex min-w-[220px] flex-1 flex-col gap-3 rounded-2xl border px-6 pb-6 pt-5",
        champion
          ? "border-[#5B4BFF] bg-[#121526] shadow-[0_0_36px_rgba(91,75,255,0.35)] lg:-mt-6 lg:pb-8 lg:pt-7"
          : "border-[#232842] bg-[#121526]/80",
      ].join(" ")}
      style={{ borderTopColor: color, borderTopWidth: 3 }}
    >
      <div className="flex items-start justify-between">
        <div className="flex flex-col gap-1">
          <span className="font-mono text-2xl font-bold leading-none" style={{ color }}>
            {String(row.rank).padStart(2, "0")}
          </span>
          <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">
            {SEAT_LABELS[row.seat]}
          </span>
        </div>
        <Shape seat={row.seat} color={color} />
      </div>

      <div className="truncate text-xl font-semibold text-ink lg:text-2xl">{row.player.name}</div>

      <div>
        <div className={`font-mono font-bold leading-none text-ink ${champion ? "text-5xl" : "text-4xl"}`}>
          {formatScore(row.score)}
        </div>
        <div className="mt-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">Points</div>
      </div>

      <div className="mt-auto flex flex-wrap items-center gap-2 pt-2">
        {champion && <WinnerChip />}
        {row.disconnected && <DisconnectedChip />}
      </div>
    </div>
  );
}

function ResultRow({ row }: { row: Row }) {
  const color = row.player.color || SEAT_COLORS[row.seat];
  return (
    <div className="flex items-center gap-4 rounded-xl border border-[#232842] bg-[#121526]/70 px-5 py-3">
      <span className="font-mono text-lg font-bold" style={{ color }}>
        {String(row.rank).padStart(2, "0")}
      </span>
      <Shape seat={row.seat} color={color} />
      <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">{SEAT_LABELS[row.seat]}</span>
      <span className="truncate text-base font-semibold text-ink">{row.player.name}</span>
      {row.disconnected && <DisconnectedChip />}
      <span className="ml-auto font-mono text-xl font-bold text-ink">{formatScore(row.score)}</span>
    </div>
  );
}

export default function ResultsScreen({
  players,
  results,
  onBackToLobby,
  modeLabel,
  onPlayAgain,
  roomCode,
  joinUrl,
}: ResultsScreenProps) {
  // No result rows at all is an empty round, not a 0-0 tie between everyone.
  const hasAnyResult = (results ?? []).some((result) => result && typeof result.playerId === "string");
  const rows = hasAnyResult ? rankResults(players, results) : [];
  const winners = rows.filter((row) => row.rank === 1);
  const headline = rows.length === 0 ? "No results yet" : winners.length > 1 ? "It's a tie!" : `${winners[0]?.player.name ?? "Nobody"} wins!`;
  const solo = rows.length === 1;
  const podiumRows = solo ? rows : rows.filter((row) => row.rank <= 3);
  // The design puts the winner in the middle with the runners-up either side.
  const podium = podiumRows.length === 3 ? [podiumRows[1], podiumRows[0], podiumRows[2]] : podiumRows;
  const rest = solo ? [] : rows.filter((row) => row.rank > 3);

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-6xl flex-col px-8 pb-12 pt-8 lg:px-16">
      <header className="flex items-center justify-between border-b border-[#232842] pb-5">
        <span className="flex items-center gap-3">
          <WiiwoohLogoMark className="size-9" />
          <span className="font-pixel text-lg tracking-[0.06em] text-ink">wiiwooh</span>
        </span>
        {roomCode && (
          <span className="flex items-center gap-4 rounded-xl border border-[#232842] bg-[#121526] p-2 pr-5">
            {joinUrl && (
              <span className="rounded-md bg-[#F4F6FA] p-1.5">
                <QRCodeSVG value={joinUrl} size={44} bgColor="#F4F6FA" level="M" />
              </span>
            )}
            <span className="flex flex-col">
              <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted">Room code</span>
              <span className="font-mono text-lg font-bold tracking-[0.14em] text-ink">{roomCode}</span>
            </span>
          </span>
        )}
      </header>

      <section className="flex flex-1 flex-col items-center justify-center py-10">
        {modeLabel && (
          <p className="text-[12px] font-semibold uppercase tracking-[0.22em] text-muted">{modeLabel}</p>
        )}
        <h1 className="mt-3 text-center text-5xl font-bold leading-tight text-ink lg:text-6xl">{headline}</h1>

        {rows.length === 0 ? (
          <p className="mt-6 max-w-md text-center text-sm text-muted">
            No scores came back from this round. Head back to the lobby and start another game.
          </p>
        ) : (
          <>
            {podium.length > 0 && (
              <div
                className={[
                  "mt-12 flex w-full flex-col items-stretch justify-center gap-6 lg:flex-row lg:items-end",
                  solo ? "mx-auto max-w-md" : "",
                ].join(" ")}
              >
                {podium.map((row) => (
                  <PodiumCard key={row.player.id} row={row} champion={row.rank === 1} />
                ))}
              </div>
            )}

            {rest.length > 0 && (
              <div className={podium.length > 0 ? "mt-6 flex w-full flex-col gap-3" : "mt-12 flex w-full max-w-2xl flex-col gap-3"}>
                {rest.map((row) => (
                  <ResultRow key={row.player.id} row={row} />
                ))}
              </div>
            )}
          </>
        )}

        <div className="mt-12 flex flex-wrap items-center justify-center gap-4">
          {onPlayAgain && (
            <button
              type="button"
              onClick={onPlayAgain}
              className="rounded-full bg-accent px-8 py-3 font-semibold text-ink shadow-[0_0_28px_rgba(124,140,255,0.45)] transition hover:brightness-110"
            >
              Play Again
            </button>
          )}
          <button
            type="button"
            onClick={onBackToLobby}
            className="rounded-full border border-[#232842] bg-[#121526] px-8 py-3 font-semibold text-ink transition hover:brightness-125"
          >
            Back to Lobby
          </button>
        </div>
      </section>
    </main>
  );
}
