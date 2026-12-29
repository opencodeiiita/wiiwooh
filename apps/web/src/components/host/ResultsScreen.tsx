import { useEffect, useMemo, useState } from "react";
import {
  rankResults,
  type PlayerResult,
  type RankedResult,
  type ResultPlayer,
} from "./ranking";

export type { PlayerResult, ResultPlayer };

export interface ResultsScreenProps {
  players: ResultPlayer[];
  results: PlayerResult[];
  onBackToLobby: () => void;
}

const SHAPES = ["circle", "triangle", "diamond", "square"] as const;
const REACTIONS = ["👏", "🔥", "😂", "😮"] as const;
const CONFETTI_COLORS = ["#ffd166", "#2ee6c8", "#ff5c8a", "#7c8cff", "#f2f4f8"];

function PlayerMark({ entry, size }: { entry: RankedResult; size: number }) {
  const shape = SHAPES[entry.playerIndex % SHAPES.length];
  const color = entry.player.color;
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      aria-hidden="true"
      className="shrink-0"
    >
      {shape === "circle" && <circle cx="12" cy="12" r="9" fill={color} />}
      {shape === "triangle" && (
        <path d="M12 3 L22 20 L2 20 Z" fill={color} />
      )}
      {shape === "diamond" && (
        <path d="M12 2 L22 12 L12 22 L2 12 Z" fill={color} />
      )}
      {shape === "square" && (
        <rect x="4" y="4" width="16" height="16" rx="2" fill={color} />
      )}
    </svg>
  );
}

/** Count up to the final score, unless the viewer prefers reduced motion. */
function useCountUp(target: number): number {
  const [value, setValue] = useState(0);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setValue(target);
      return;
    }
    let frame = 0;
    const start = performance.now();
    const duration = 900;
    const tick = (now: number) => {
      const progress = Math.min((now - start) / duration, 1);
      setValue(Math.round(target * (1 - (1 - progress) ** 3)));
      if (progress < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target]);
  return value;
}

function PodiumCard({ entry }: { entry: RankedResult }) {
  const score = useCountUp(entry.score);
  const isWinner = entry.rank === 1;
  return (
    <article
      aria-label={`Rank ${entry.rank}: ${entry.player.name}, ${entry.score} points${entry.disconnected ? ", disconnected" : ""}`}
      className={`relative flex w-44 flex-col items-center rounded-2xl border bg-surface px-4 pb-6 text-center sm:w-52 ${
        isWinner
          ? "border-line pt-10 shadow-[0_0_60px_rgba(255,209,102,0.15)]"
          : "border-line pt-8"
      } ${entry.disconnected ? "opacity-50 grayscale" : ""}`}
      style={isWinner ? { borderColor: "#ffd166" } : undefined}
    >
      {isWinner && (
        <span aria-hidden="true" className="absolute -top-7 text-4xl">
          👑
        </span>
      )}
      <span className="font-pixel text-3xl text-ink">
        {String(entry.rank).padStart(2, "0")}
      </span>
      <div className="mt-4">
        <PlayerMark entry={entry} size={isWinner ? 56 : 44} />
      </div>
      <p className="mt-3 max-w-full truncate text-lg font-bold text-ink">
        <span className="mr-2 font-mono text-sm text-muted">
          P{entry.playerIndex + 1}
        </span>
        {entry.player.name}
      </p>
      <p className="mt-1 font-pixel text-2xl text-ink">{score}</p>
      <p className="font-mono text-[11px] tracking-[0.2em] text-muted">
        POINTS
      </p>
      {isWinner && (
        <span className="mt-3 rounded-full bg-[#2ee6c8] px-3 py-1 font-mono text-[11px] font-bold tracking-widest text-bg">
          WINNER
        </span>
      )}
      {entry.disconnected && (
        <span className="mt-3 rounded-full bg-pill px-3 py-1 font-mono text-[11px] tracking-widest text-muted">
          DISCONNECTED
        </span>
      )}
    </article>
  );
}

function Confetti() {
  const pieces = useMemo(
    () =>
      Array.from({ length: 36 }, (_, i) => ({
        left: `${(i * 37) % 100}%`,
        delay: `${(i % 12) * 0.18}s`,
        color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
        rotate: `${(i * 47) % 360}deg`,
      })),
    [],
  );
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      <style>{`
        @keyframes results-confetti-fall {
          0% { transform: translateY(-5vh) rotate(0deg); opacity: 1; }
          100% { transform: translateY(105vh) rotate(720deg); opacity: 0; }
        }
        .results-confetti-piece {
          animation: results-confetti-fall 3.2s ease-in forwards;
        }
        @media (prefers-reduced-motion: reduce) {
          .results-confetti-piece { animation: none; opacity: 0; }
        }
      `}</style>
      {pieces.map((piece, i) => (
        <span
          key={i}
          className="results-confetti-piece absolute top-0 block h-3 w-2 rounded-[2px]"
          style={{
            left: piece.left,
            backgroundColor: piece.color,
            animationDelay: piece.delay,
            transform: `rotate(${piece.rotate})`,
          }}
        />
      ))}
    </div>
  );
}

/**
 * Host results screen (design H6). Purely presentational: everything it
 * shows comes from props, so the host page owns the room state. The
 * design's Play Again action has no handler in the agreed props, so only
 * Back to Lobby is rendered rather than a dead button.
 */
export default function ResultsScreen({
  players,
  results,
  onBackToLobby,
}: ResultsScreenProps) {
  const ranked = useMemo(() => rankResults(players, results), [players, results]);
  const [reactions, setReactions] = useState<Record<string, boolean>>({});
  const [shareStatus, setShareStatus] = useState("");

  const winners = ranked.filter((entry) => entry.rank === 1);
  const podium = ranked.slice(0, 3);
  const rest = ranked.slice(3);
  // Winner in the centre, runner-up left, third right. With a tie at the
  // top both winners stay on the podium at winner height.
  const podiumOrder =
    podium.length === 3 ? [podium[1], podium[0], podium[2]] : podium;

  const heading =
    ranked.length === 0
      ? "No results yet"
      : winners.length > 1
        ? "It's a tie!"
        : `${winners[0].player.name} wins!`;

  async function handleShare() {
    const text =
      winners.length > 1
        ? `It's a tie on wiiwooh with ${winners[0].score} points!`
        : `${winners[0]?.player.name} wins on wiiwooh with ${winners[0]?.score} points!`;
    try {
      if (navigator.share) {
        await navigator.share({ title: "wiiwooh results", text });
        setShareStatus("Shared");
      } else {
        await navigator.clipboard.writeText(text);
        setShareStatus("Result copied to clipboard");
      }
    } catch {
      // Sharing was cancelled or is unavailable; leave the screen as-is.
      setShareStatus("");
    }
  }

  return (
    <main className="relative flex min-h-full flex-col items-center overflow-hidden bg-bg px-6 py-12 font-sans">
      {ranked.length > 0 && <Confetti />}
      <p className="font-mono text-xs tracking-[0.35em] text-muted">
        RESULTS
      </p>
      <h1 className="mt-3 text-center font-pixel text-4xl text-ink sm:text-5xl">
        {heading}
      </h1>

      {ranked.length === 0 ? (
        <p className="mt-8 max-w-sm text-center text-muted">
          Nobody scored in this game, so there is no podium to show.
        </p>
      ) : (
        <>
          <section
            aria-label="Podium"
            className="mt-14 flex flex-wrap items-end justify-center gap-4"
          >
            {podiumOrder.map((entry) => (
              <PodiumCard key={entry.player.id} entry={entry} />
            ))}
          </section>

          {rest.length > 0 && (
            <ol aria-label="Other players" className="mt-6 w-full max-w-2xl space-y-2">
              {rest.map((entry) => (
                <li
                  key={entry.player.id}
                  className={`flex items-center gap-4 rounded-xl border border-line bg-surface px-5 py-3 ${
                    entry.disconnected ? "opacity-50 grayscale" : ""
                  }`}
                >
                  <span className="font-pixel text-lg text-muted">
                    {String(entry.rank).padStart(2, "0")}
                  </span>
                  <PlayerMark entry={entry} size={24} />
                  <span className="font-mono text-sm text-muted">
                    P{entry.playerIndex + 1}
                  </span>
                  <span className="min-w-0 flex-1 truncate font-bold text-ink">
                    {entry.player.name}
                  </span>
                  {entry.disconnected && (
                    <span className="rounded-full bg-pill px-3 py-1 font-mono text-[11px] tracking-widest text-muted">
                      DISCONNECTED
                    </span>
                  )}
                  <span className="font-pixel text-lg text-ink">
                    {entry.score}
                  </span>
                </li>
              ))}
            </ol>
          )}
        </>
      )}

      <div className="mt-10 flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={onBackToLobby}
          className="rounded-xl bg-accent px-6 py-3 font-bold text-white transition hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          Back to Lobby
        </button>
        {ranked.length > 0 && (
          <button
            type="button"
            onClick={handleShare}
            className="rounded-xl border border-line bg-surface px-6 py-3 font-bold text-ink transition hover:bg-wash focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            Share result
          </button>
        )}
      </div>
      {shareStatus && (
        <p role="status" className="mt-3 text-sm text-muted">
          {shareStatus}
        </p>
      )}

      {ranked.length > 0 && (
        <div className="mt-6 flex items-center gap-2" aria-label="Reactions">
          {REACTIONS.map((emoji) => {
            const active = reactions[emoji] ?? false;
            return (
              <button
                key={emoji}
                type="button"
                aria-pressed={active}
                aria-label={`React with ${emoji}`}
                onClick={() =>
                  setReactions((prev) => ({ ...prev, [emoji]: !active }))
                }
                className={`rounded-full border px-3 py-1.5 text-lg transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
                  active
                    ? "border-accent bg-wash"
                    : "border-line bg-surface hover:bg-wash"
                }`}
              >
                {emoji}
                {active && <span className="ml-1 text-sm text-ink">1</span>}
              </button>
            );
          })}
        </div>
      )}
    </main>
  );
}
