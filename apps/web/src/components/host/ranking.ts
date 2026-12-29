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

/**
 * Join results to players and rank them, highest score first.
 * Results for unknown players are ignored, a player's first result
 * wins if duplicated, and tied scores share a rank (1, 1, 3) while
 * keeping their original order, so a top tie produces two winners.
 */
export function rankResults(
  players: ResultPlayer[],
  results: PlayerResult[],
): RankedResult[] {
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
