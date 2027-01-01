export type ResultsPlayer = { id: string; name: string; color: string };
export type PlayerResult = { playerId: string; score: number; disconnected: boolean };

export type RankedPlayer = ResultsPlayer & {
  seat: number;
  score: number;
  disconnected: boolean;
  rank: number;
};

/** Keep the first valid result per known player and rank equal scores together. */
export function rankResults(
  players: readonly ResultsPlayer[],
  results: readonly PlayerResult[],
): RankedPlayer[] {
  const scores = new Map<string, PlayerResult>();
  for (const result of results) {
    if (Number.isFinite(result.score) && !scores.has(result.playerId)) {
      scores.set(result.playerId, result);
    }
  }

  const seen = new Set<string>();
  const entries: Omit<RankedPlayer, "rank">[] = [];
  players.forEach((player, seat) => {
    if (seen.has(player.id)) return;
    seen.add(player.id);
    const result = scores.get(player.id);
    if (result)
      entries.push({ ...player, seat, score: result.score, disconnected: result.disconnected });
  });

  entries.sort((a, b) => b.score - a.score || a.seat - b.seat);
  let rank = 0;
  return entries.map((entry, index) => {
    if (index === 0 || entry.score !== entries[index - 1].score) rank = index + 1;
    return { ...entry, rank };
  });
}
