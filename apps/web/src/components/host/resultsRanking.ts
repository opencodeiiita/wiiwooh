import { PLAYER_HEX } from "../../theme/playerColors";

export type Player = { id: string; name: string; color: string };
export type Result = { playerId: string; score: number; disconnected?: boolean };

const seatColors = [PLAYER_HEX.sky, PLAYER_HEX.orange, PLAYER_HEX.green, PLAYER_HEX.pink];

function playerColor(color: string, index: number) {
  if (Object.hasOwn(PLAYER_HEX, color)) return PLAYER_HEX[color as keyof typeof PLAYER_HEX];
  if (/^#(?:[\da-f]{3}|[\da-f]{6})$/i.test(color)) return color;
  return seatColors[index] ?? "#C5CBDB";
}

export function rankResults(players: readonly Player[], results: readonly Result[]) {
  // Keep the first valid score per player. A missing score mustn't outrank a negative one.
  const seen = new Set<string>();
  const sorted = results
    .filter(({ playerId, score }) => {
      if (!Number.isFinite(score) || seen.has(playerId)) return false;
      seen.add(playerId);
      return true;
    })
    // Stable sort keeps the input order within each connection group.
    .sort((a, b) => b.score - a.score || Number(!!a.disconnected) - Number(!!b.disconnected));

  let rank = 0;
  return sorted.map((result, index) => {
    if (result.score !== sorted[index - 1]?.score) rank = index + 1;
    const seat = players.findIndex(({ id }) => id === result.playerId);
    const player = players[seat];
    return {
      ...result,
      rank,
      seat: seat < 0 ? null : seat + 1,
      name: player?.name.trim() || "Unknown player",
      color: playerColor(player?.color ?? "", seat),
    };
  });
}

export type Standing = ReturnType<typeof rankResults>[number];
