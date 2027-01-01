import { PLAYER_HEX, type PlayerColor } from "../../theme/playerColors";
import { rankResults } from "./rankResults";

type Player = { id: string; name: string; color: PlayerColor };
type Result = { playerId: string; score: number; disconnected: boolean };
type Props = { players: Player[]; results: Result[]; onBackToLobby: () => void };

// Shape follows the player's colour, so identity never relies on colour alone.
const SHAPE: Record<PlayerColor, string> = {
  sky: "circle(50%)",
  orange: "polygon(50% 0, 100% 100%, 0 100%)",
  green: "polygon(50% 0, 100% 50%, 50% 100%, 0 50%)",
  pink: "inset(0)",
};
const HEIGHT: Record<number, string> = { 1: "sm:min-h-80", 2: "sm:min-h-64", 3: "sm:min-h-52" };
// Podium order on wide screens: second, first, third, then a tied fourth.
const ORDER = ["sm:order-2", "sm:order-1", "sm:order-3", "sm:order-4"];

const pad = (n: number) => String(n).padStart(2, "0");

function Shape({ color }: { color: PlayerColor }) {
  return (
    <span aria-hidden="true" className="size-8 shrink-0" style={{ background: PLAYER_HEX[color], clipPath: SHAPE[color] }} />
  );
}

function Disconnected() {
  return (
    <span className="rounded-md border border-white/10 px-2 py-1 text-xs font-semibold uppercase tracking-wide text-[#EF4444]">
      Disconnected
    </span>
  );
}

export default function ResultsScreen({ players, results, onBackToLobby }: Props) {
  const rows = rankResults(results).map((r) => {
    const seat = players.findIndex((p) => p.id === r.playerId);
    const player: Player = players[seat] ?? { id: r.playerId, name: "Unknown player", color: "sky" };
    return { ...r, player, label: seat < 0 ? "" : `P${seat + 1}` };
  });
  const winners = rows.filter((r) => r.rank === 1);
  const podium = rows.filter((r) => r.rank <= 3);
  const rest = rows.filter((r) => r.rank > 3);

  const title =
    rows.length === 0 ? "No results yet"
    : winners.length > 1 ? "It's a tie!"
    : rows.length === 1 ? "Round complete"
    : `${winners[0].player.name} wins!`;

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-5xl flex-col items-center justify-center gap-6 p-6">
      <h1 className="max-w-full break-words text-center text-4xl font-bold sm:text-6xl">{title}</h1>
      {rows.length === 0 && <p className="text-muted">Play a round to see scores here.</p>}

      {podium.length > 0 && (
        <ol className="flex w-full flex-col items-stretch justify-center gap-4 sm:flex-row sm:items-end">
          {podium.map((r, i) => {
            const hex = PLAYER_HEX[r.player.color];
            const won = r.rank === 1 && rows.length > 1;
            return (
              <li
                key={r.playerId}
                className={`flex min-w-0 flex-col gap-2 rounded-xl border border-t-4 bg-surface p-5 sm:max-w-80 sm:flex-1 ${HEIGHT[r.rank]} ${ORDER[i]}`}
                style={{
                  borderColor: won ? "#5B4BFF" : "#232842",
                  borderTopColor: hex,
                }}
              >
                <div className="flex items-start justify-between">
                  <span className="font-mono text-3xl font-bold" style={{ color: hex }}>{pad(r.rank)}</span>
                  <Shape color={r.player.color} />
                </div>
                <span className="text-sm font-bold" style={{ color: hex }}>{r.label}</span>
                <span className="truncate text-3xl font-semibold" title={r.player.name}>{r.player.name}</span>
                <span className="font-mono text-4xl font-bold">{r.score.toLocaleString("en-US")}</span>
                <span className="text-xs font-semibold uppercase tracking-widest text-muted">Points</span>
                <div className="mt-auto flex flex-wrap gap-2">
                  {won && (
                    <span className="rounded-md bg-[#14D9B5] px-2 py-1 text-xs font-bold uppercase text-bg">
                      ✓ {winners.length > 1 ? "Tied first" : "Winner"}
                    </span>
                  )}
                  {r.disconnected && <Disconnected />}
                </div>
              </li>
            );
          })}
        </ol>
      )}

      {rest.length > 0 && (
        <ol className="w-full">
          {rest.map((r) => (
            <li key={r.playerId} className="flex items-center gap-4 rounded-xl border border-[#232842] bg-surface p-5">
              <span className="font-mono text-2xl font-bold" style={{ color: PLAYER_HEX[r.player.color] }}>{pad(r.rank)}</span>
              <Shape color={r.player.color} />
              <span className="font-bold" style={{ color: PLAYER_HEX[r.player.color] }}>{r.label}</span>
              <span className="min-w-0 flex-1 truncate text-2xl font-semibold">{r.player.name}</span>
              {r.disconnected && <Disconnected />}
              <span className="font-mono text-2xl font-bold">{r.score.toLocaleString("en-US")}</span>
            </li>
          ))}
        </ol>
      )}

      <button
        type="button"
        onClick={onBackToLobby}
        className="cursor-pointer rounded-xl border border-[#232842] bg-surface px-10 py-3 text-lg font-semibold hover:border-[#5B4BFF] focus-visible:outline-2 focus-visible:outline-[#5B4BFF]"
      >
        ← Back to Lobby
      </button>
    </main>
  );
}
