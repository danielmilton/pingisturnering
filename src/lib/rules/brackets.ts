/**
 * SBTF Bracket/Knockout Rules
 * - Single elimination bracket
 * - Cross-group seeding: 1st in Group A vs 2nd in Group B, etc.
 * - Placement matches (3rd/4th place)
 */

interface BracketEntry {
  playerId: string | null;
  groupPosition: number;
  groupIndex: number;
}

interface BracketMatch {
  round: number; // 1=final, 2=semi, 4=quarter, etc.
  position: number;
  player1: BracketEntry | null;
  player2: BracketEntry | null;
}

export function generateSingleEliminationBracket(
  players: Array<{ id: string; ranking: number }>
): BracketMatch[] {
  const sorted = [...players].sort((a, b) => b.ranking - a.ranking);
  const bracketSize = nextPowerOf2(sorted.length);
  const rounds = Math.log2(bracketSize);
  const matches: BracketMatch[] = [];

  // Seed players into first round
  const seeded = seedBracket(sorted, bracketSize);

  // Generate first round matches
  const firstRound = bracketSize / 2;
  for (let i = 0; i < firstRound; i++) {
    matches.push({
      round: firstRound,
      position: i + 1,
      player1: seeded[i * 2]
        ? { playerId: seeded[i * 2]!.id, groupPosition: 0, groupIndex: 0 }
        : null,
      player2: seeded[i * 2 + 1]
        ? { playerId: seeded[i * 2 + 1]!.id, groupPosition: 0, groupIndex: 0 }
        : null,
    });
  }

  // Generate subsequent rounds (empty, to be filled as results come in)
  for (let r = firstRound / 2; r >= 1; r /= 2) {
    for (let p = 1; p <= r; p++) {
      matches.push({
        round: r,
        position: p,
        player1: null,
        player2: null,
      });
    }
  }

  return matches;
}

export function generateKnockoutFromGroups(
  groupStandings: Array<Array<{ playerId: string; position: number }>>,
  advanceCount: number = 2
): { aBracket: BracketMatch[]; bBracket: BracketMatch[] } {
  // A-bracket: top players from each group with cross-seeding
  const aPlayers: BracketEntry[] = [];
  const bPlayers: BracketEntry[] = [];

  for (let gi = 0; gi < groupStandings.length; gi++) {
    const group = groupStandings[gi];
    for (let pi = 0; pi < group.length; pi++) {
      const entry: BracketEntry = {
        playerId: group[pi].playerId,
        groupPosition: pi + 1,
        groupIndex: gi,
      };
      if (pi < advanceCount) {
        aPlayers.push(entry);
      } else {
        bPlayers.push(entry);
      }
    }
  }

  // Cross-seed: 1A vs 2B, 1B vs 2A for 2 groups
  const aBracket = crossSeedBracket(aPlayers, groupStandings.length);
  const bBracket = crossSeedBracket(bPlayers, groupStandings.length);

  return { aBracket, bBracket };
}

function crossSeedBracket(
  entries: BracketEntry[],
  groupCount: number
): BracketMatch[] {
  const matches: BracketMatch[] = [];

  if (entries.length <= 1) return matches;

  const bracketSize = nextPowerOf2(entries.length);
  const firstRound = bracketSize / 2;

  // Sort entries for cross-seeding: alternate group winners vs runners-up from other groups
  const sorted = [...entries].sort((a, b) => {
    if (a.groupPosition !== b.groupPosition)
      return a.groupPosition - b.groupPosition;
    return a.groupIndex - b.groupIndex;
  });

  // Cross-seed: pair 1st from one group with 2nd from another
  const paired: (BracketEntry | null)[] = new Array(bracketSize).fill(null);
  for (let i = 0; i < sorted.length; i++) {
    paired[i] = sorted[i];
  }

  // Create cross-group pairings
  if (groupCount === 2 && entries.length >= 4) {
    // Standard cross-seeding for 2 groups
    const g1First = entries.find((e) => e.groupIndex === 0 && e.groupPosition === 1);
    const g1Second = entries.find((e) => e.groupIndex === 0 && e.groupPosition === 2);
    const g2First = entries.find((e) => e.groupIndex === 1 && e.groupPosition === 1);
    const g2Second = entries.find((e) => e.groupIndex === 1 && e.groupPosition === 2);

    // 1A vs 2B, 1B vs 2A
    if (g1First && g2Second && g2First && g1Second) {
      matches.push({
        round: 2,
        position: 1,
        player1: g1First,
        player2: g2Second,
      });
      matches.push({
        round: 2,
        position: 2,
        player1: g2First,
        player2: g1Second,
      });
      // Final
      matches.push({ round: 1, position: 1, player1: null, player2: null });
      return matches;
    }
  }

  // Generic bracket for more groups
  for (let i = 0; i < firstRound; i++) {
    matches.push({
      round: firstRound,
      position: i + 1,
      player1: paired[i * 2] || null,
      player2: paired[i * 2 + 1] || null,
    });
  }

  for (let r = firstRound / 2; r >= 1; r /= 2) {
    for (let p = 1; p <= r; p++) {
      matches.push({ round: r, position: p, player1: null, player2: null });
    }
  }

  return matches;
}

function seedBracket<T>(players: T[], bracketSize: number): (T | null)[] {
  const result: (T | null)[] = new Array(bracketSize).fill(null);
  for (let i = 0; i < players.length; i++) {
    result[i] = players[i];
  }
  return result;
}

function nextPowerOf2(n: number): number {
  let p = 1;
  while (p < n) p *= 2;
  return p;
}

export function generateRoundRobinMatches(
  playerIds: string[]
): Array<{ player1Id: string; player2Id: string }> {
  const matches: Array<{ player1Id: string; player2Id: string }> = [];
  for (let i = 0; i < playerIds.length; i++) {
    for (let j = i + 1; j < playerIds.length; j++) {
      matches.push({ player1Id: playerIds[i], player2Id: playerIds[j] });
    }
  }
  return matches;
}
