"use client";

import { useEffect, useState, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import { getServer, getFirstServerForSet } from "@/lib/rules/service";
import {
  isSetComplete,
  getSetWinner,
  setsToWinMatch,
  getMatchWinner,
} from "@/lib/rules/scoring";

interface MatchData {
  id: string;
  player1Id: string | null;
  player2Id: string | null;
  player1: { name: string } | null;
  player2: { name: string } | null;
  winnerId: string | null;
  walkover: boolean;
  tournament: { setsPerMatch: number };
  sets: Array<{
    id: string;
    setNumber: number;
    player1Score: number;
    player2Score: number;
  }>;
}

export default function MatchPage() {
  const params = useParams();
  const router = useRouter();
  const [match, setMatch] = useState<MatchData | null>(null);
  const [sets, setSets] = useState<
    Array<{ player1Score: number; player2Score: number }>
  >([]);
  const [currentSet, setCurrentSet] = useState(0);
  const [saving, setSaving] = useState(false);
  const [firstServer] = useState<1 | 2>(1);

  const matchId = params.matchId as string;
  const tournamentId = params.id as string;

  const loadMatch = useCallback(async () => {
    const res = await fetch(`/api/tournaments/${tournamentId}`);
    if (res.ok) {
      const tournament = await res.json();
      const m = tournament.matches.find(
        (m: { id: string }) => m.id === matchId
      );
      if (m) {
        setMatch({ ...m, tournament: { setsPerMatch: tournament.setsPerMatch } });
        if (m.sets.length > 0) {
          setSets(
            m.sets.map((s: { player1Score: number; player2Score: number }) => ({
              player1Score: s.player1Score,
              player2Score: s.player2Score,
            }))
          );
          setCurrentSet(m.sets.length - 1);
        } else {
          setSets([{ player1Score: 0, player2Score: 0 }]);
          setCurrentSet(0);
        }
      }
    }
  }, [tournamentId, matchId]);

  useEffect(() => {
    loadMatch();
  }, [loadMatch]);

  if (!match) {
    return <div className="text-center py-16 text-gray-500">Laddar...</div>;
  }

  if (!match.player1 || !match.player2) {
    return (
      <div className="text-center py-16">
        <p className="text-gray-500">
          Spelarna har inte fastställts för denna match ännu.
        </p>
        <button
          onClick={() => router.push(`/tournaments/${tournamentId}`)}
          className="mt-4 text-blue-600 hover:underline"
        >
          Tillbaka till turnering
        </button>
      </div>
    );
  }

  const setsPerMatch = match.tournament.setsPerMatch;
  const requiredSets = setsToWinMatch(setsPerMatch);
  const currentSetData = sets[currentSet] || { player1Score: 0, player2Score: 0 };

  const serverForSet = getFirstServerForSet(currentSet + 1, firstServer);
  const currentServer = getServer(
    currentSetData.player1Score,
    currentSetData.player2Score,
    serverForSet
  );

  const matchWinner = getMatchWinner(sets, setsPerMatch);

  function addPoint(player: 1 | 2) {
    if (matchWinner) return;

    const newSets = [...sets];
    const current = { ...newSets[currentSet] };

    if (isSetComplete(current.player1Score, current.player2Score)) {
      // Start new set
      newSets.push({ player1Score: 0, player2Score: 0 });
      if (player === 1) newSets[newSets.length - 1].player1Score = 1;
      else newSets[newSets.length - 1].player2Score = 1;
      setSets(newSets);
      setCurrentSet(newSets.length - 1);
      return;
    }

    if (player === 1) current.player1Score++;
    else current.player2Score++;
    newSets[currentSet] = current;
    setSets(newSets);

    // Auto-advance to new set if this set is complete
    if (
      isSetComplete(current.player1Score, current.player2Score) &&
      !getMatchWinner(newSets, setsPerMatch)
    ) {
      newSets.push({ player1Score: 0, player2Score: 0 });
      setSets(newSets);
      setCurrentSet(newSets.length - 1);
    }
  }

  function undoPoint() {
    const newSets = [...sets];
    const current = { ...newSets[currentSet] };

    if (current.player1Score === 0 && current.player2Score === 0) {
      if (currentSet > 0) {
        newSets.pop();
        setSets(newSets);
        setCurrentSet(currentSet - 1);
      }
      return;
    }

    // Undo last point (rough heuristic)
    if (current.player1Score >= current.player2Score && current.player1Score > 0) {
      current.player1Score--;
    } else if (current.player2Score > 0) {
      current.player2Score--;
    }
    newSets[currentSet] = current;
    setSets(newSets);
  }

  async function saveResult() {
    setSaving(true);
    const res = await fetch(`/api/matches/${matchId}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sets }),
    });

    if (res.ok) {
      router.push(`/tournaments/${tournamentId}`);
    }
    setSaving(false);
  }

  return (
    <div className="max-w-lg mx-auto space-y-6">
      <button
        onClick={() => router.push(`/tournaments/${tournamentId}`)}
        className="text-blue-600 hover:underline text-sm"
      >
        &larr; Tillbaka till turnering
      </button>

      <div className="bg-white rounded-xl border border-gray-200 p-6">
        {/* Score display */}
        <div className="flex items-center justify-center gap-8 mb-6">
          <div className="text-center flex-1">
            <div
              className={`text-lg font-semibold ${
                matchWinner === 1 ? "text-green-600" : "text-gray-900"
              }`}
            >
              {match.player1!.name}
            </div>
            {currentServer === 1 && !matchWinner && (
              <div className="text-xs text-blue-600 font-medium mt-1">
                Servar
              </div>
            )}
          </div>
          <div className="text-center">
            <div className="text-4xl font-bold text-gray-900">
              {currentSetData.player1Score} - {currentSetData.player2Score}
            </div>
            <div className="text-sm text-gray-500 mt-1">
              Set {currentSet + 1}
            </div>
          </div>
          <div className="text-center flex-1">
            <div
              className={`text-lg font-semibold ${
                matchWinner === 2 ? "text-green-600" : "text-gray-900"
              }`}
            >
              {match.player2!.name}
            </div>
            {currentServer === 2 && !matchWinner && (
              <div className="text-xs text-blue-600 font-medium mt-1">
                Servar
              </div>
            )}
          </div>
        </div>

        {/* Set overview */}
        <div className="flex justify-center gap-2 mb-6">
          {sets.map((s, i) => {
            const winner = getSetWinner(s.player1Score, s.player2Score);
            return (
              <button
                key={i}
                onClick={() => setCurrentSet(i)}
                className={`px-3 py-1 rounded-lg text-sm font-medium ${
                  i === currentSet
                    ? "bg-blue-100 text-blue-700"
                    : winner === 1
                      ? "bg-green-100 text-green-700"
                      : winner === 2
                        ? "bg-red-100 text-red-700"
                        : "bg-gray-100 text-gray-600"
                }`}
              >
                {s.player1Score}-{s.player2Score}
              </button>
            );
          })}
        </div>

        {/* Match sets summary */}
        <div className="text-center text-sm text-gray-500 mb-6">
          Set:{" "}
          {sets.filter((s) => getSetWinner(s.player1Score, s.player2Score) === 1).length}
          {" - "}
          {sets.filter((s) => getSetWinner(s.player1Score, s.player2Score) === 2).length}
          {" "}(bäst av {setsPerMatch})
        </div>

        {/* Score buttons */}
        {!matchWinner ? (
          <div className="flex gap-4 mb-4">
            <button
              onClick={() => addPoint(1)}
              className="flex-1 bg-blue-600 text-white py-4 rounded-xl text-lg font-bold hover:bg-blue-700 active:bg-blue-800"
            >
              Poäng {match.player1!.name}
            </button>
            <button
              onClick={() => addPoint(2)}
              className="flex-1 bg-red-600 text-white py-4 rounded-xl text-lg font-bold hover:bg-red-700 active:bg-red-800"
            >
              Poäng {match.player2!.name}
            </button>
          </div>
        ) : (
          <div className="text-center py-4 bg-green-50 rounded-xl mb-4">
            <div className="text-lg font-bold text-green-700">
              {matchWinner === 1 ? match.player1!.name : match.player2!.name}{" "}
              vinner!
            </div>
          </div>
        )}

        <div className="flex gap-3">
          <button
            onClick={undoPoint}
            className="flex-1 border border-gray-300 text-gray-700 py-2 rounded-lg font-medium hover:bg-gray-50"
          >
            Ångra
          </button>
          <button
            onClick={saveResult}
            disabled={saving}
            className="flex-1 bg-green-600 text-white py-2 rounded-lg font-medium hover:bg-green-700 disabled:opacity-50"
          >
            {saving ? "Sparar..." : "Spara resultat"}
          </button>
        </div>
      </div>
    </div>
  );
}
