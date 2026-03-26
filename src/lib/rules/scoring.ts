/**
 * SBTF Scoring Rules
 * - Set won at 11 points with minimum 2-point lead at deuce
 * - Match is best of 5 (win 3) or best of 7 (win 4)
 */

export const POINTS_TO_WIN_SET = 11;
export const MIN_LEAD_AT_DEUCE = 2;
export const DEUCE_THRESHOLD = 10;

export function isSetComplete(score1: number, score2: number): boolean {
  const maxScore = Math.max(score1, score2);
  const diff = Math.abs(score1 - score2);

  if (maxScore < POINTS_TO_WIN_SET) return false;
  if (score1 >= DEUCE_THRESHOLD && score2 >= DEUCE_THRESHOLD) {
    return diff >= MIN_LEAD_AT_DEUCE;
  }
  return maxScore >= POINTS_TO_WIN_SET;
}

export function getSetWinner(score1: number, score2: number): 1 | 2 | null {
  if (!isSetComplete(score1, score2)) return null;
  return score1 > score2 ? 1 : 2;
}

export function setsToWinMatch(setsPerMatch: number): number {
  return Math.ceil(setsPerMatch / 2); // 5 → 3, 7 → 4
}

export function isMatchComplete(
  sets: Array<{ player1Score: number; player2Score: number }>,
  setsPerMatch: number
): boolean {
  const required = setsToWinMatch(setsPerMatch);
  let wins1 = 0;
  let wins2 = 0;

  for (const set of sets) {
    const winner = getSetWinner(set.player1Score, set.player2Score);
    if (winner === 1) wins1++;
    if (winner === 2) wins2++;
  }

  return wins1 >= required || wins2 >= required;
}

export function getMatchWinner(
  sets: Array<{ player1Score: number; player2Score: number }>,
  setsPerMatch: number
): 1 | 2 | null {
  const required = setsToWinMatch(setsPerMatch);
  let wins1 = 0;
  let wins2 = 0;

  for (const set of sets) {
    const winner = getSetWinner(set.player1Score, set.player2Score);
    if (winner === 1) wins1++;
    if (winner === 2) wins2++;
  }

  if (wins1 >= required) return 1;
  if (wins2 >= required) return 2;
  return null;
}

export function getMatchScore(
  sets: Array<{ player1Score: number; player2Score: number }>
): { setsWon1: number; setsWon2: number } {
  let setsWon1 = 0;
  let setsWon2 = 0;

  for (const set of sets) {
    const winner = getSetWinner(set.player1Score, set.player2Score);
    if (winner === 1) setsWon1++;
    if (winner === 2) setsWon2++;
  }

  return { setsWon1, setsWon2 };
}
