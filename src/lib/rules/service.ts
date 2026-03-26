/**
 * SBTF Service Rules
 * - Each player serves 2 consecutive points
 * - At deuce (10-10+), service alternates every point
 */

export function getServer(
  score1: number,
  score2: number,
  firstServer: 1 | 2
): 1 | 2 {
  const totalPoints = score1 + score2;
  const isDeuce = score1 >= 10 && score2 >= 10;

  if (isDeuce) {
    // At deuce: alternate every point
    return totalPoints % 2 === 0 ? firstServer : (firstServer === 1 ? 2 : 1);
  }

  // Normal play: alternate every 2 points
  const serviceBlock = Math.floor(totalPoints / 2);
  return serviceBlock % 2 === 0 ? firstServer : (firstServer === 1 ? 2 : 1);
}

export function getFirstServerForSet(
  setNumber: number,
  matchFirstServer: 1 | 2
): 1 | 2 {
  // Service alternates each set
  if (setNumber % 2 === 1) return matchFirstServer;
  return matchFirstServer === 1 ? 2 : 1;
}

export function shouldSwitchSides(
  setNumber: number,
  totalSets: number,
  score1: number,
  score2: number
): boolean {
  // Switch sides after each set (handled by set transitions)
  // In the deciding set, switch when either player reaches 5
  const isDecidingSet = setNumber === totalSets;
  if (isDecidingSet) {
    return (score1 + score2 === 5) || // exactly when someone reaches 5 total
      (score1 === 5 && score2 === 0) ||
      (score1 === 0 && score2 === 5);
  }
  return false;
}
