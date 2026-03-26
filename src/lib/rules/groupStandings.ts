/**
 * SBTF Group Stage Standings
 * - Win = 2 points, Loss (played) = 1 point, Walkover loss = 0 points
 * - Tiebreakers (head-to-head only):
 *   1. Match points among tied players
 *   2. Set ratio among tied players
 *   3. Point (ball) ratio among tied players
 */

import { getSetWinner, getMatchWinner } from "./scoring";

interface MatchResult {
  player1Id: string;
  player2Id: string;
  winnerId: string | null;
  walkover: boolean;
  sets: Array<{ player1Score: number; player2Score: number }>;
  setsPerMatch: number;
}

export interface PlayerStanding {
  playerId: string;
  playerName: string;
  matchesPlayed: number;
  matchesWon: number;
  matchesLost: number;
  matchPoints: number;
  setsWon: number;
  setsLost: number;
  pointsWon: number;
  pointsLost: number;
  position: number;
}

function getMatchPointsForPlayer(
  playerId: string,
  match: MatchResult
): number {
  if (match.walkover) {
    if (match.winnerId === playerId) return 2;
    return 0;
  }
  if (!match.winnerId) return 0;
  return match.winnerId === playerId ? 2 : 1;
}

function getStatsFromMatches(
  playerId: string,
  matches: MatchResult[]
): Omit<PlayerStanding, "playerId" | "playerName" | "position"> {
  let matchesPlayed = 0;
  let matchesWon = 0;
  let matchesLost = 0;
  let matchPoints = 0;
  let setsWon = 0;
  let setsLost = 0;
  let pointsWon = 0;
  let pointsLost = 0;

  for (const match of matches) {
    if (match.player1Id !== playerId && match.player2Id !== playerId) continue;
    if (!match.winnerId && !match.walkover) continue; // unfinished

    const isPlayer1 = match.player1Id === playerId;
    matchesPlayed++;
    matchPoints += getMatchPointsForPlayer(playerId, match);

    if (match.winnerId === playerId) {
      matchesWon++;
    } else {
      matchesLost++;
    }

    for (const set of match.sets) {
      const winner = getSetWinner(set.player1Score, set.player2Score);
      if (winner === null) continue;

      if (isPlayer1) {
        if (winner === 1) setsWon++;
        else setsLost++;
        pointsWon += set.player1Score;
        pointsLost += set.player2Score;
      } else {
        if (winner === 2) setsWon++;
        else setsLost++;
        pointsWon += set.player2Score;
        pointsLost += set.player1Score;
      }
    }
  }

  return {
    matchesPlayed,
    matchesWon,
    matchesLost,
    matchPoints,
    setsWon,
    setsLost,
    pointsWon,
    pointsLost,
  };
}

function filterHeadToHead(
  playerIds: string[],
  matches: MatchResult[]
): MatchResult[] {
  const idSet = new Set(playerIds);
  return matches.filter(
    (m) => idSet.has(m.player1Id) && idSet.has(m.player2Id)
  );
}

export function calculateGroupStandings(
  players: Array<{ id: string; name: string }>,
  matches: MatchResult[]
): PlayerStanding[] {
  // Calculate base stats
  const standings: PlayerStanding[] = players.map((p) => ({
    playerId: p.id,
    playerName: p.name,
    position: 0,
    ...getStatsFromMatches(p.id, matches),
  }));

  // Sort by match points first
  standings.sort((a, b) => b.matchPoints - a.matchPoints);

  // Resolve ties using SBTF tiebreaker rules
  let i = 0;
  let currentPosition = 1;

  while (i < standings.length) {
    // Find group of tied players
    const tiedGroup: number[] = [i];
    let j = i + 1;
    while (j < standings.length && standings[j].matchPoints === standings[i].matchPoints) {
      tiedGroup.push(j);
      j++;
    }

    if (tiedGroup.length === 1) {
      standings[i].position = currentPosition;
      currentPosition++;
      i++;
      continue;
    }

    // Resolve ties with head-to-head tiebreakers
    const tiedPlayerIds = tiedGroup.map((idx) => standings[idx].playerId);
    resolveTies(standings, tiedGroup, tiedPlayerIds, matches);

    // Assign positions
    for (const idx of tiedGroup) {
      standings[idx].position = currentPosition + tiedGroup.indexOf(idx);
    }
    currentPosition += tiedGroup.length;
    i = j;
  }

  // Re-sort by position
  standings.sort((a, b) => a.position - b.position);
  return standings;
}

function resolveTies(
  standings: PlayerStanding[],
  indices: number[],
  playerIds: string[],
  allMatches: MatchResult[]
): void {
  if (indices.length <= 1) return;

  const h2hMatches = filterHeadToHead(playerIds, allMatches);

  // Step 1: Head-to-head match points
  const h2hPoints = new Map<string, number>();
  for (const pid of playerIds) {
    const stats = getStatsFromMatches(pid, h2hMatches);
    h2hPoints.set(pid, stats.matchPoints);
  }

  // Check if this resolves anything
  const sortedByH2H = [...indices].sort(
    (a, b) =>
      (h2hPoints.get(standings[b].playerId) ?? 0) -
      (h2hPoints.get(standings[a].playerId) ?? 0)
  );

  // Reorder indices
  for (let k = 0; k < sortedByH2H.length; k++) {
    const temp = standings[indices[k]];
    standings[indices[k]] = standings[sortedByH2H[k]];
    standings[sortedByH2H[k]] = temp;
  }

  // Step 2: If still tied, use set ratio
  const h2hSetRatio = new Map<string, number>();
  for (const pid of playerIds) {
    const stats = getStatsFromMatches(pid, h2hMatches);
    h2hSetRatio.set(
      pid,
      stats.setsLost === 0 ? stats.setsWon * 100 : stats.setsWon / stats.setsLost
    );
  }

  indices.sort(
    (a, b) =>
      (h2hSetRatio.get(standings[b].playerId) ?? 0) -
      (h2hSetRatio.get(standings[a].playerId) ?? 0)
  );

  // Step 3: If still tied, use point ratio
  const h2hPointRatio = new Map<string, number>();
  for (const pid of playerIds) {
    const stats = getStatsFromMatches(pid, h2hMatches);
    h2hPointRatio.set(
      pid,
      stats.pointsLost === 0
        ? stats.pointsWon * 100
        : stats.pointsWon / stats.pointsLost
    );
  }

  indices.sort(
    (a, b) =>
      (h2hPointRatio.get(standings[b].playerId) ?? 0) -
      (h2hPointRatio.get(standings[a].playerId) ?? 0)
  );
}
