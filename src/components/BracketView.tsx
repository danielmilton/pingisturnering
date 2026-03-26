"use client";

interface BracketMatch {
  id: string;
  player1?: { name: string } | null;
  player2?: { name: string } | null;
  winner?: { name: string } | null;
  winnerId?: string | null;
  player1Id?: string | null;
  player2Id?: string | null;
  bracketRound: number;
  bracketPosition: number;
  sets: Array<{ player1Score: number; player2Score: number }>;
}

interface BracketViewProps {
  matches: BracketMatch[];
  title: string;
  onMatchClick?: (matchId: string) => void;
}

export default function BracketView({
  matches,
  title,
  onMatchClick,
}: BracketViewProps) {
  if (matches.length === 0) return null;

  const rounds = [...new Set(matches.map((m) => m.bracketRound))].sort(
    (a, b) => b - a
  );

  const roundLabels: Record<number, string> = {
    1: "Final",
    2: "Semifinal",
    4: "Kvartsfinal",
    8: "Åttondelsfinal",
  };

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-4 overflow-x-auto">
      <h3 className="font-semibold text-gray-900 mb-4">{title}</h3>
      <div className="flex gap-8 min-w-max">
        {rounds.map((round) => {
          const roundMatches = matches
            .filter((m) => m.bracketRound === round)
            .sort((a, b) => a.bracketPosition - b.bracketPosition);

          return (
            <div key={round} className="flex flex-col gap-4">
              <div className="text-xs font-medium text-gray-500 text-center mb-2">
                {roundLabels[round] || `Omgång ${round}`}
              </div>
              <div className="flex flex-col gap-4 justify-around flex-1">
                {roundMatches.map((match) => {
                  const setScores = match.sets
                    .map((s) => `${s.player1Score}-${s.player2Score}`)
                    .join(", ");

                  return (
                    <div
                      key={match.id}
                      onClick={() => onMatchClick?.(match.id)}
                      className={`border border-gray-200 rounded-lg w-56 overflow-hidden ${
                        onMatchClick ? "cursor-pointer hover:border-blue-300" : ""
                      }`}
                    >
                      <div
                        className={`px-3 py-2 text-sm flex justify-between ${
                          match.winnerId && match.winnerId === match.player1Id
                            ? "bg-green-50 font-medium"
                            : "bg-white"
                        }`}
                      >
                        <span className="truncate">
                          {match.player1?.name || "TBD"}
                        </span>
                      </div>
                      <div className="border-t border-gray-100" />
                      <div
                        className={`px-3 py-2 text-sm flex justify-between ${
                          match.winnerId && match.winnerId === match.player2Id
                            ? "bg-green-50 font-medium"
                            : "bg-white"
                        }`}
                      >
                        <span className="truncate">
                          {match.player2?.name || "TBD"}
                        </span>
                      </div>
                      {setScores && (
                        <div className="border-t border-gray-100 px-3 py-1 text-xs text-gray-500 bg-gray-50">
                          {setScores}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
