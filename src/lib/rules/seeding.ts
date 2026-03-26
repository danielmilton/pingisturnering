/**
 * SBTF Seeding Rules
 * - Players sorted by ranking (highest first)
 * - Snake/serpentine seeding into groups
 *   e.g., 2 groups: Seed 1→A, 2→B, 3→B, 4→A, 5→A, 6→B...
 */

interface Player {
  id: string;
  name: string;
  ranking: number;
}

export function seedPlayersIntoGroups(
  players: Player[],
  numberOfGroups: number
): Player[][] {
  // Sort by ranking descending (higher = better)
  const sorted = [...players].sort((a, b) => b.ranking - a.ranking);

  const groups: Player[][] = Array.from({ length: numberOfGroups }, () => []);

  // Snake seeding
  for (let i = 0; i < sorted.length; i++) {
    const round = Math.floor(i / numberOfGroups);
    const pos = i % numberOfGroups;
    // Even rounds: left to right, odd rounds: right to left
    const groupIndex = round % 2 === 0 ? pos : numberOfGroups - 1 - pos;
    groups[groupIndex].push(sorted[i]);
  }

  return groups;
}

export function calculateNumberOfGroups(playerCount: number): number {
  // Aim for groups of 3-4 players
  if (playerCount <= 4) return 1;
  if (playerCount <= 8) return 2;
  if (playerCount <= 12) return 3;
  if (playerCount <= 16) return 4;
  return Math.ceil(playerCount / 4);
}

export function generateGroupNames(count: number): string[] {
  return Array.from({ length: count }, (_, i) =>
    `Grupp ${String.fromCharCode(65 + i)}`
  );
}
