export type ResultsPlayer = { id: string; name: string; color: string };
export type RoundResult = { playerId: string; score: number; disconnected: boolean };
export type RankedPlayer = RoundResult & { player: ResultsPlayer; seat: number; rank: number };

export function rankResults(players: readonly ResultsPlayer[], results: readonly RoundResult[]): RankedPlayer[] {
  const byId = new Map(results.map(result => [result.playerId, result]));
  const sorted = players.flatMap((player, seat) => {
    const result = byId.get(player.id);
    return result && Number.isFinite(result.score) ? [{ ...result, player, seat }] : [];
  }).sort((a, b) => b.score - a.score || a.seat - b.seat);
  let rank = 0;
  return sorted.map((entry, index) => {
    if (index === 0 || entry.score !== sorted[index - 1]?.score) rank = index + 1;
    return { ...entry, rank };
  });
}
