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
};

const SEAT_STYLES = [
  { label: "P1", shape: "circle", color: "#38BDF8" },
  { label: "P2", shape: "triangle", color: "#FB923C" },
  { label: "P3", shape: "diamond", color: "#4ADE80" },
  { label: "P4", shape: "square", color: "#F472B6" },
] as const;

function PlayerMark({ index }: { index: number }) {
  const seat = SEAT_STYLES[index % SEAT_STYLES.length];

  return (
    <div className="flex shrink-0 items-center gap-2">
      <span
        aria-hidden="true"
        className="grid size-9 place-items-center"
      >
        {seat.shape === "circle" && (
          <span
            className="size-5 rounded-full"
            style={{ backgroundColor: seat.color }}
          />
        )}
        {seat.shape === "triangle" && (
          <span
            className="size-0 border-x-[11px] border-b-[20px] border-x-transparent"
            style={{ borderBottomColor: seat.color }}
          />
        )}
        {seat.shape === "diamond" && (
          <span
            className="size-4 rotate-45 rounded-[2px]"
            style={{ backgroundColor: seat.color }}
          />
        )}
        {seat.shape === "square" && (
          <span
            className="size-5 rounded-[3px]"
            style={{ backgroundColor: seat.color }}
          />
        )}
      </span>
      <span
        className="font-mono text-xs font-bold tracking-wider"
        style={{ color: seat.color }}
      >
        {seat.label}
      </span>
    </div>
  );
}

function ordinal(rank: number) {
  const remainder = rank % 100;

  if (remainder >= 11 && remainder <= 13) {
    return `${rank}TH`;
  }

  switch (rank % 10) {
    case 1:
      return `${rank}ST`;
    case 2:
      return `${rank}ND`;
    case 3:
      return `${rank}RD`;
    default:
      return `${rank}TH`;
  }
}

export default function ResultsScreen({
  players,
  results,
  onBackToLobby,
}: ResultsScreenProps) {
  const playerById = new Map(players.map((player) => [player.id, player]));

  const rankedResults = results
    .map((result, originalIndex) => ({
      ...result,
      originalIndex,
      player: playerById.get(result.playerId),
    }))
    .filter(
      (result): result is typeof result & { player: ResultsPlayer } =>
        result.player !== undefined,
    )
    .sort(
      (a, b) =>
        b.score - a.score || a.originalIndex - b.originalIndex,
    );

  let previousScore: number | undefined;
  let currentRank = 0;

  const standings = rankedResults.map((result, index) => {
    if (previousScore !== result.score) {
      currentRank = index + 1;
      previousScore = result.score;
    }

    return {
      ...result,
      rank: currentRank,
      playerIndex: players.findIndex(
        (player) => player.id === result.playerId,
      ),
    };
  });

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#0D1117] px-5 py-10 text-white sm:px-8">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-0 size-[520px] -translate-x-1/2 rounded-full bg-[#5B4BFF]/10 blur-[140px]"
      />

      <section className="relative z-10 w-full max-w-4xl">
        <header className="mb-9 text-center sm:mb-12">
          <p className="mb-4 font-mono text-xs font-bold tracking-[0.35em] text-[#52F2D4]">
            ROUND COMPLETE
          </p>

          <h1 className="text-4xl font-bold tracking-tight sm:text-6xl">
            RESULTS<span className="text-[#52F2D4]">.</span>
          </h1>

          <p className="mt-3 text-sm text-[#7D859E] sm:text-base">
            The scores are in. Here's how everyone did.
          </p>
        </header>

        <div className="overflow-hidden rounded-2xl border border-[#232842] bg-[#121526] shadow-2xl shadow-black/30">
          <div className="flex items-center justify-between border-b border-[#232842] px-5 py-5 sm:px-8">
            <div>
              <h2 className="text-sm font-semibold tracking-wide text-white sm:text-base">
                FINAL STANDINGS
              </h2>
              <p className="mt-1 text-xs text-[#7D859E]">
                {standings.length}{" "}
                {standings.length === 1 ? "PLAYER" : "PLAYERS"}
              </p>
            </div>

            <span className="rounded-full border border-[#14D9B5]/25 bg-[#14D9B5]/10 px-3 py-1.5 text-[10px] font-bold tracking-widest text-[#52F2D4]">
              COMPLETED
            </span>
          </div>

          {standings.length === 0 ? (
            <div className="px-6 py-20 text-center">
              <div className="mx-auto mb-5 grid size-16 place-items-center rounded-2xl border border-[#232842] bg-[#0D1117] text-2xl text-[#7D859E]">
                —
              </div>
              <h3 className="text-lg font-semibold">
                No results yet
              </h3>
              <p className="mt-2 text-sm text-[#7D859E]">
                There are no recorded scores for this round.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[#232842]">
              {standings.map((entry) => {
                const seat = SEAT_STYLES[
                  entry.playerIndex % SEAT_STYLES.length
                ];
                const isWinner = entry.rank === 1;

                return (
                  <article
                    key={entry.playerId}
                    className={`flex items-center gap-3 px-4 py-5 transition-colors sm:gap-5 sm:px-8 ${
                      isWinner
                        ? "bg-[#5B4BFF]/[0.09]"
                        : "hover:bg-white/[0.02]"
                    }`}
                  >
                    <div className="w-12 shrink-0 sm:w-16">
                      <span
                        className={`font-mono text-lg font-bold sm:text-xl ${
                          isWinner ? "text-[#52F2D4]" : "text-[#7D859E]"
                        }`}
                      >
                        {ordinal(entry.rank)}
                      </span>
                    </div>

                    <PlayerMark index={entry.playerIndex} />

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="truncate text-sm font-semibold text-white sm:text-base">
                          {entry.player.name}
                        </h3>

                        {isWinner && (
                          <span className="rounded-full bg-[#52F2D4]/10 px-2 py-0.5 text-[9px] font-bold tracking-wider text-[#52F2D4]">
                            TOP SCORE
                          </span>
                        )}
                      </div>

                      <div className="mt-1 flex items-center gap-2">
                        <span
                          className="size-1.5 rounded-full"
                          style={{
                            backgroundColor: entry.disconnected
                              ? "#F59E0B"
                              : "#14D9B5",
                          }}
                        />
                        <span
                          className={`text-[10px] font-semibold uppercase tracking-wider ${
                            entry.disconnected
                              ? "text-[#F59E0B]"
                              : "text-[#14D9B5]"
                          }`}
                        >
                          {entry.disconnected
                            ? "Disconnected"
                            : "Connected"}
                        </span>
                      </div>
                    </div>

                    <div className="shrink-0 text-right">
                      <p className="font-mono text-xl font-bold tabular-nums text-white sm:text-2xl">
                        {entry.score.toLocaleString("en-US")}
                      </p>
                      <p className="mt-1 text-[9px] font-semibold tracking-[0.2em] text-[#7D859E]">
                        POINTS
                      </p>
                    </div>

                    <span
                      aria-hidden="true"
                      className="hidden size-2 shrink-0 rounded-full sm:block"
                      style={{ backgroundColor: seat.color }}
                    />
                  </article>
                );
              })}
            </div>
          )}

          <footer className="border-t border-[#232842] bg-[#0D1117]/50 p-5 sm:px-8 sm:py-6">
            <button
              type="button"
              onClick={onBackToLobby}
              className="flex w-full items-center justify-center gap-3 rounded-xl bg-gradient-to-r from-[#6657FF] to-[#4B3BEB] px-6 py-4 text-sm font-semibold text-white shadow-lg shadow-[#5B4BFF]/20 transition hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#52F2D4] active:scale-[0.99]"
            >
              <span aria-hidden="true">←</span>
              BACK TO LOBBY
            </button>
          </footer>
        </div>

        <p className="mt-6 text-center font-mono text-[10px] tracking-widest text-[#7D859E]">
          WIIWOOH <span className="text-[#52F2D4]">/</span> PLAY
          TOGETHER
        </p>
      </section>
    </main>
  );
}