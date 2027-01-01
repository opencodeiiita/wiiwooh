import { QRCodeSVG } from "qrcode.react";
import { WiiwoohLogoMark } from "../controller/WiiwoohBrand";
import {
  rankResults,
  type PlayerResult,
  type RankedPlayer,
  type ResultsPlayer,
} from "./rankResults";

type ResultsScreenProps = {
  players: readonly ResultsPlayer[];
  results: readonly PlayerResult[];
  onBackToLobby: () => void;
  onPlayAgain?: () => void;
  gameName?: string;
  mode?: string;
  room?: { code: string; joinUrl?: string };
};

const numberFormat = new Intl.NumberFormat("en-US", { maximumFractionDigits: 20 });
const shapes = ["circle", "triangle", "diamond", "square"] as const;
const mono = "font-mono font-bold tabular-nums";
const button =
  "inline-flex min-h-12 items-center justify-center gap-3 rounded-xl border px-6 py-3 text-base font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#a69dff] motion-reduce:transition-none sm:min-w-64 sm:text-xl";

function IdentityShape({ player }: { player: RankedPlayer }) {
  const shape = shapes[player.seat % shapes.length];
  return (
    <svg
      viewBox="0 0 48 48"
      className="size-10 shrink-0 sm:size-16"
      aria-hidden="true"
      fill={player.color}
    >
      {shape === "circle" && <circle cx="24" cy="24" r="20" />}
      {shape === "triangle" && <path d="M24 3 46 43H2Z" />}
      {shape === "diamond" && <path d="m24 2 22 22-22 22L2 24Z" />}
      {shape === "square" && <rect x="5" y="5" width="38" height="38" rx="4" />}
    </svg>
  );
}

function Disconnected() {
  return (
    <span className="inline-flex w-fit items-center gap-1.5 rounded-lg border border-[#343047] bg-[#171821] px-2.5 py-1 text-xs font-semibold text-[#ff8181]">
      <svg
        viewBox="0 0 20 20"
        className="size-4"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.7"
        aria-hidden="true"
      >
        <circle cx="10" cy="10" r="8" />
        <path d="M10 5.5v5.5m0 2.5v1" />
      </svg>
      Disconnected
    </span>
  );
}

function PodiumCard({ player, position }: { player: RankedPlayer; position?: number }) {
  const first = player.rank === 1;
  return (
    <li
      className={`relative flex min-w-0 flex-col rounded-2xl border bg-[#161b2b] p-5 sm:p-7 ${first ? "border-2 border-[#6557ff] sm:min-h-[clamp(320px,41vh,440px)] sm:pt-7" : "border-[#293149]"} ${!first ? (player.rank === 2 ? "sm:min-h-[clamp(250px,31vh,336px)]" : "sm:min-h-[clamp(215px,27vh,288px)]") : ""} ${position === undefined ? "" : ["sm:order-2", "sm:order-1", "sm:order-3"][position]}`}
      style={{ borderTopColor: player.color, borderTopWidth: 4 }}
    >
      <div className="flex items-start justify-between gap-3">
        <span
          className={`${mono} text-3xl leading-none sm:text-5xl`}
          style={{ color: player.color }}
        >
          <span className="sr-only">Rank </span>
          {String(player.rank).padStart(2, "0")}
        </span>
        <IdentityShape player={player} />
      </div>
      <span
        className="mt-3 text-sm font-semibold sm:mt-5 sm:text-xl"
        style={{ color: player.color }}
      >
        P{player.seat + 1}
      </span>
      <h2 className="mt-1 break-words text-2xl font-bold leading-tight text-white sm:text-4xl lg:text-5xl">
        {player.name}
      </h2>
      <p
        className={`${mono} mt-2 break-all text-3xl leading-tight text-white sm:text-5xl lg:text-7xl`}
      >
        {numberFormat.format(player.score)}
      </p>
      <span className="mt-1 text-xs font-semibold uppercase tracking-[0.16em] sm:text-base text-[#a1aac0]">
        Points
      </span>
      {(first || player.disconnected) && (
        <div className="mt-auto flex flex-wrap items-center gap-2 pt-4">
          {first && (
            <span className="rounded-lg bg-[#14d9b5] px-3 py-1.5 text-xs font-bold uppercase tracking-wider text-[#0d1117]">
              <span aria-hidden="true">✓ </span>
              Winner
            </span>
          )}
          {player.disconnected && <Disconnected />}
        </div>
      )}
    </li>
  );
}

function ResultRow({ player }: { player: RankedPlayer }) {
  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl border border-[#293149] bg-[#161b2b] px-4 py-3 sm:min-h-[104px] sm:px-7">
      <span className={`${mono} text-xl`} style={{ color: player.color }}>
        <span className="sr-only">Rank </span>
        {String(player.rank).padStart(2, "0")}
      </span>
      <IdentityShape player={player} />
      <span className="text-sm font-semibold" style={{ color: player.color }}>
        P{player.seat + 1}
      </span>
      <span className="min-w-0 flex-1 break-words text-lg font-bold text-white sm:text-3xl">
        {player.name}
      </span>
      {player.disconnected && <Disconnected />}
      <span className={`${mono} ml-auto text-xl text-white sm:text-3xl`}>
        <span className="sr-only">Points: </span>
        {numberFormat.format(player.score)}
      </span>
    </li>
  );
}

export default function ResultsScreen({
  players,
  results,
  onBackToLobby,
  onPlayAgain,
  gameName,
  mode,
  room,
}: ResultsScreenProps) {
  const ranked = rankResults(players, results);
  const winners = ranked.filter((player) => player.rank === 1);
  // The top three positions are presented as a podium. Remaining entries stay in score order.
  const podium = ranked.slice(0, 3);
  const rest = ranked.slice(3);

  return (
    <main className="min-h-screen bg-[#0d1117] p-2 text-[#f2f4f8] sm:p-4">
      <div className="mx-auto flex min-h-[calc(100vh-2rem)] max-w-[1920px] flex-col rounded-[24px] border border-[#293149] bg-[#10151a] px-4 pb-5 sm:rounded-[36px] sm:px-8 lg:px-12">
        <header className="flex min-h-20 items-center justify-between gap-3 border-b border-[#293149] py-3 sm:min-h-32">
          <div className="flex items-center gap-2 text-2xl font-bold tracking-tight text-white sm:text-5xl">
            <WiiwoohLogoMark className="size-9 sm:size-16" /> wiiwooh
          </div>
          {room && (
            <div className="flex items-center gap-3 rounded-xl border border-[#293149] bg-[#121624] p-2 sm:pr-5">
              {room.joinUrl && (
                <QRCodeSVG
                  value={room.joinUrl}
                  size={76}
                  className="rounded-sm bg-white p-1"
                  aria-label="Room join QR code"
                />
              )}
              <div>
                <div className="text-[10px] font-semibold uppercase sm:text-sm tracking-wider text-[#a1aac0]">
                  Room code
                </div>
                <div className={`${mono} text-xl tracking-widest text-white sm:text-3xl`}>
                  {room.code}
                </div>
              </div>
            </div>
          )}
        </header>

        <section
          aria-labelledby="results-title"
          className="mx-auto flex w-full max-w-[1360px] flex-1 flex-col py-6 sm:py-7"
        >
          <div className="mb-6 text-center sm:mb-10">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#a1aac0] sm:text-xl">
              {[gameName, mode].filter(Boolean).join(" / ") || "Round results"}
            </p>
            <h1
              id="results-title"
              className="mt-2 break-words text-3xl font-bold tracking-tight text-white sm:text-6xl lg:text-[80px]"
            >
              {winners.length === 0
                ? "No results yet"
                : winners.length === 1
                  ? `${winners[0].name} wins!`
                  : "It’s a tie!"}
            </h1>
            {winners.length > 1 && (
              <p className="mt-2 break-words text-sm text-[#c5cbdb]">
                {winners.map((p) => p.name).join(" · ")} share first place
              </p>
            )}
          </div>
          {ranked.length === 0 ? (
            <div className="rounded-2xl border border-[#293149] bg-[#161b2b] px-6 py-12 text-center">
              <p className="text-xl font-semibold text-white">No scores to display</p>
              <p className="mt-2 text-sm text-[#a1aac0]">
                Return to the lobby to set up the next round.
              </p>
            </div>
          ) : (
            <>
              <ul
                aria-label="Podium"
                className={`grid items-end gap-4 sm:gap-8 ${podium.length === 1 ? "mx-auto w-full max-w-md grid-cols-1" : podium.length === 2 ? "mx-auto w-full max-w-3xl grid-cols-1 sm:grid-cols-2" : "grid-cols-1 sm:grid-cols-3"}`}
              >
                {podium.map((player, index) => (
                  <PodiumCard
                    key={player.id}
                    player={player}
                    position={podium.length === 3 ? index : undefined}
                  />
                ))}
              </ul>
              {rest.length > 0 && (
                <ul aria-label="Remaining results" className="mt-4 grid gap-3 sm:mt-6">
                  {rest.map((player) => (
                    <ResultRow key={player.id} player={player} />
                  ))}
                </ul>
              )}
            </>
          )}
          <div className="mt-6 flex flex-wrap justify-center gap-3 sm:mt-8">
            {onPlayAgain && (
              <button
                type="button"
                onClick={onPlayAgain}
                className={`${button} border-[#8075ff] bg-[#5141eb] text-white hover:bg-[#6253ff]`}
              >
                <span aria-hidden="true">↻</span> Play Again
              </button>
            )}
            <button
              type="button"
              onClick={onBackToLobby}
              className={`${button} border-[#343c58] bg-[#161b2b] text-white hover:bg-[#222a40]`}
            >
              <span aria-hidden="true">←</span> Back to Lobby
            </button>
          </div>
        </section>
      </div>
    </main>
  );
}
