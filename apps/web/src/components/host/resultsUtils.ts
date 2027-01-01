import type { GameResult, PlayerPublic } from "@wiiwooh/shared";

export type PlayerColor = PlayerPublic["color"];
export type PlayerShape = "circle" | "triangle" | "diamond" | "square";

export type ResultsPlayer = {
  id: string;
  name: string;
  color: PlayerColor;
};

export type ResultEntry = GameResult["results"][number];

export type PlayerIdentity = {
  label: "P1" | "P2" | "P3" | "P4";
  hex: string;
  shape: PlayerShape;
  shapeName: string;
};

/**
 * Seat identity mapping from design/host-screens/NotAditya01/design.txt
 * (kept consistent with controller JoinScreen).
 */
export const PLAYER_IDENTITY: Record<PlayerColor, PlayerIdentity> = {
  sky: { label: "P1", hex: "#38BDF8", shape: "circle", shapeName: "circle" },
  orange: { label: "P2", hex: "#FB923C", shape: "triangle", shapeName: "triangle" },
  green: { label: "P3", hex: "#4ADE80", shape: "diamond", shapeName: "diamond" },
  pink: { label: "P4", hex: "#F472B6", shape: "square", shapeName: "square" },
};

export type RankedResult = {
  playerId: string;
  name: string;
  color: PlayerColor;
  identity: PlayerIdentity;
  score: number;
  disconnected: boolean;
  rank: number;
  isWinner: boolean;
};

const FALLBACK_COLORS: readonly PlayerColor[] = ["sky", "orange", "green", "pink"];

export function formatRank(rank: number): string {
  return String(Math.max(1, rank)).padStart(2, "0");
}

export function formatScore(score: number): string {
  return new Intl.NumberFormat("en-US").format(score);
}

/**
 * Sorts results from highest to lowest score (preserving player list order on ties)
 * and assigns standard competition ranks (1, 1, 3, 4).
 */
export function rankResults(
  players: readonly ResultsPlayer[],
  results: readonly ResultEntry[],
): RankedResult[] {
  if (results.length === 0) return [];

  const playerOrder = new Map<string, number>();
  const playerMap = new Map<string, ResultsPlayer>();
  players.forEach((player, index) => {
    playerOrder.set(player.id, index);
    playerMap.set(player.id, player);
  });

  const indexed = results.map((entry, resultIndex) => {
    const player = playerMap.get(entry.playerId);
    const order = playerOrder.get(entry.playerId) ?? players.length + resultIndex;
    const color = player?.color ?? FALLBACK_COLORS[order % FALLBACK_COLORS.length];
    const name = player?.name ?? entry.playerId;

    return {
      entry,
      name,
      color,
      order,
    };
  });

  indexed.sort((a, b) => {
    if (b.entry.score !== a.entry.score) return b.entry.score - a.entry.score;
    return a.order - b.order;
  });

  const ranked: RankedResult[] = [];
  for (let i = 0; i < indexed.length; i++) {
    const item = indexed[i];
    const prev = i > 0 ? indexed[i - 1] : undefined;
    const rank = prev && prev.entry.score === item.entry.score ? ranked[i - 1].rank : i + 1;

    ranked.push({
      playerId: item.entry.playerId,
      name: item.name,
      color: item.color,
      identity: PLAYER_IDENTITY[item.color],
      score: item.entry.score,
      disconnected: item.entry.disconnected,
      rank,
      isWinner: rank === 1,
    });
  }

  return ranked;
}

export function buildResultsHeadline(ranked: readonly RankedResult[]): string {
  if (ranked.length === 0) return "No scores recorded";

  const winners = ranked.filter((item) => item.isWinner);
  if (winners.length === 1) return `${winners[0].name} wins!`;
  if (winners.length === 2) return `${winners[0].name} & ${winners[1].name} tie!`;
  if (winners.length === ranked.length) return "All players tie!";
  return `${winners.length}-way tie for 1st!`;
}
