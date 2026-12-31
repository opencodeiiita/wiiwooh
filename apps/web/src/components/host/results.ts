import { PLAYER_HEX, type PlayerColor } from "../../theme/playerColors";

export interface ResultsPlayer {
  id: string;
  name: string;
  color: string;
}

export interface PlayerResult {
  playerId: string;
  score: number;
  disconnected: boolean;
}

export interface RankedResult extends PlayerResult {
  name: string;
  color: string;
  seat: number | null;
  rank: number;
}

function playerHex(color: string): string {
  if (Object.hasOwn(PLAYER_HEX, color)) return PLAYER_HEX[color as PlayerColor];
  return /^#[0-9a-f]{6}$/i.test(color) ? color : "#7D859E";
}

/** Competition ranking: equal scores share a rank, and the next rank skips them. */
export function rankResults(players: readonly ResultsPlayer[], results: readonly PlayerResult[]): RankedResult[] {
  const seats = new Map(players.map((player, index) => [player.id, { player, index }]));
  const sorted = [...results].sort((a, b) =>
    b.score - a.score ||
    (seats.get(a.playerId)?.index ?? Infinity) - (seats.get(b.playerId)?.index ?? Infinity),
  );
  let rank = 0;
  return sorted.map((result, index) => {
    if (index === 0 || result.score !== sorted[index - 1].score) rank = index + 1;
    const entry = seats.get(result.playerId);
    return {
      ...result,
      rank,
      name: entry?.player.name || "Unknown player",
      color: playerHex(entry?.player.color ?? ""),
      seat: entry ? entry.index + 1 : null,
    };
  });
}
