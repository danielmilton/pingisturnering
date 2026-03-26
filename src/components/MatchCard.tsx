"use client";

import Link from "next/link";

interface MatchCardProps {
  match: {
    id: string;
    player1?: { name: string } | null;
    player2?: { name: string } | null;
    winner?: { name: string } | null;
    winnerId?: string | null;
    player1Id?: string | null;
    player2Id?: string | null;
    walkover: boolean;
    sets: Array<{ player1Score: number; player2Score: number }>;
  };
  tournamentId: string;
}

export default function MatchCard({ match, tournamentId }: MatchCardProps) {
  const setsWon1 = match.sets.filter(
    (s) => s.player1Score > s.player2Score
  ).length;
  const setsWon2 = match.sets.filter(
    (s) => s.player2Score > s.player1Score
  ).length;

  return (
    <Link
      href={`/tournaments/${tournamentId}/match/${match.id}`}
      className="block border border-gray-200 rounded-lg p-3 hover:border-blue-300 transition-colors"
    >
      <div className="flex items-center justify-between">
        <div className="flex-1">
          <div
            className={`text-sm ${
              match.winnerId === match.player1Id
                ? "font-bold text-green-700"
                : "text-gray-700"
            }`}
          >
            {match.player1?.name || "TBD"}
          </div>
          <div
            className={`text-sm ${
              match.winnerId === match.player2Id
                ? "font-bold text-green-700"
                : "text-gray-700"
            }`}
          >
            {match.player2?.name || "TBD"}
          </div>
        </div>
        <div className="text-right">
          {match.walkover ? (
            <span className="text-xs text-gray-500">WO</span>
          ) : match.winnerId ? (
            <div className="text-sm font-medium text-gray-900">
              {setsWon1} - {setsWon2}
            </div>
          ) : (
            <span className="text-xs text-blue-600 font-medium">Spela</span>
          )}
        </div>
      </div>
    </Link>
  );
}
