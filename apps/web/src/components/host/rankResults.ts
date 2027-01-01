export type ScoreLike = { playerId: string; score: number };

/** Highest score first. Ties share a rank and the next rank is skipped (1, 1, 3). */
export function rankResults<T extends ScoreLike>(results: readonly T[]): (T & { rank: number })[] {
  const sorted = [...results].sort((a, b) => b.score - a.score);
  return sorted.map((r) => ({ ...r, rank: sorted.findIndex((o) => o.score === r.score) + 1 }));
}
