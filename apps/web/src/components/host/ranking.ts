export interface ResultPlayer {
  id: string;
  name: string;
  color: string;
}

export interface PlayerResult {
  playerId: string;
  score: number;
  disconnected?: boolean;
}

export interface RankedResult {
  player: ResultPlayer;
  playerIndex: number;
  score: number;
  disconnected: boolean;
  rank: number;
}

export function rankResults(players: ResultPlayer[], results: PlayerResult[]): RankedResult[] {
  const indexById = new Map(players.map((player, index) => [player.id, index]));
  const seen = new Set<string>();
  const joined: Omit<RankedResult, "rank">[] = [];
  for (const result of results) {
    const playerIndex = indexById.get(result.playerId);
    if (playerIndex === undefined || seen.has(result.playerId)) continue;
    seen.add(result.playerId);
    joined.push({
      player: players[playerIndex],
      playerIndex,
      score: result.score,
      disconnected: result.disconnected ?? false,
    });
  }
  joined.sort((a, b) => b.score - a.score);
  return joined.map((entry, index) => ({
    ...entry,
    rank:
      index > 0 && entry.score === joined[index - 1].score
        ? joined.findIndex((other) => other.score === entry.score) + 1
        : index + 1,
  }));
}
