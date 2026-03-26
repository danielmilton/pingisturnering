"use client";

import { useEffect, useState, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import GroupTable from "@/components/GroupTable";
import BracketView from "@/components/BracketView";
import MatchCard from "@/components/MatchCard";
import type { PlayerStanding } from "@/lib/rules/groupStandings";

interface Tournament {
  id: string;
  name: string;
  date: string;
  format: string;
  setsPerMatch: number;
  status: string;
  userId: string;
  players: Array<{ id: string; name: string; ranking: number }>;
  groups: Array<{
    id: string;
    name: string;
    players: Array<{ player: { id: string; name: string } }>;
    matches: Array<{
      id: string;
      player1Id: string | null;
      player2Id: string | null;
      player1: { name: string } | null;
      player2: { name: string } | null;
      winner: { name: string } | null;
      winnerId: string | null;
      walkover: boolean;
      sets: Array<{ player1Score: number; player2Score: number }>;
    }>;
  }>;
  matches: Array<{
    id: string;
    stage: string;
    player1Id: string | null;
    player2Id: string | null;
    player1: { name: string } | null;
    player2: { name: string } | null;
    winner: { name: string } | null;
    winnerId: string | null;
    walkover: boolean;
    bracketRound: number | null;
    bracketPosition: number | null;
    groupId: string | null;
    sets: Array<{ player1Score: number; player2Score: number }>;
  }>;
}

interface GroupStanding {
  groupId: string;
  groupName: string;
  standings: PlayerStanding[];
}

const FORMAT_LABELS: Record<string, string> = {
  SINGLE_ELIMINATION: "Utslagsspel",
  GROUP_AND_KNOCKOUT: "Gruppspel + Slutspel",
  ROUND_ROBIN: "Round-robin",
};

export default function TournamentPage() {
  const params = useParams();
  const router = useRouter();
  const { data: session } = useSession();
  const [tournament, setTournament] = useState<Tournament | null>(null);
  const [standings, setStandings] = useState<GroupStanding[]>([]);
  const [newPlayer, setNewPlayer] = useState({ name: "", ranking: 0 });
  const [loading, setLoading] = useState(true);

  const id = params.id as string;

  const loadTournament = useCallback(async () => {
    const res = await fetch(`/api/tournaments/${id}`);
    if (res.ok) {
      setTournament(await res.json());
    }
  }, [id]);

  const loadStandings = useCallback(async () => {
    const res = await fetch(`/api/tournaments/${id}/standings`);
    if (res.ok) {
      setStandings(await res.json());
    }
  }, [id]);

  useEffect(() => {
    Promise.all([loadTournament(), loadStandings()]).then(() =>
      setLoading(false)
    );
  }, [loadTournament, loadStandings]);

  if (loading) {
    return <div className="text-center py-16 text-gray-500">Laddar...</div>;
  }

  if (!tournament) {
    return (
      <div className="text-center py-16 text-gray-500">
        Turnering hittades inte
      </div>
    );
  }

  const isOwner =
    session?.user && (session.user as { id: string }).id === tournament.userId;

  async function addPlayer(e: React.FormEvent) {
    e.preventDefault();
    if (!newPlayer.name) return;

    await fetch(`/api/tournaments/${id}/players`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(newPlayer),
    });

    setNewPlayer({ name: "", ranking: 0 });
    loadTournament();
  }

  async function removePlayer(playerId: string) {
    await fetch(`/api/tournaments/${id}/players`, {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ playerId }),
    });
    loadTournament();
  }

  async function generateTournament() {
    const res = await fetch(`/api/tournaments/${id}/generate`, {
      method: "POST",
    });
    if (res.ok) {
      await loadTournament();
      await loadStandings();
    }
  }

  const knockoutAMatches = tournament.matches
    .filter((m) => m.stage === "KNOCKOUT_A" && m.bracketRound)
    .map((m) => ({
      ...m,
      bracketRound: m.bracketRound!,
      bracketPosition: m.bracketPosition!,
    }));

  const knockoutBMatches = tournament.matches
    .filter((m) => m.stage === "KNOCKOUT_B" && m.bracketRound)
    .map((m) => ({
      ...m,
      bracketRound: m.bracketRound!,
      bracketPosition: m.bracketPosition!,
    }));

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-gray-900">{tournament.name}</h1>
        <p className="text-gray-500 mt-1">
          {new Date(tournament.date).toLocaleDateString("sv-SE")} &middot;{" "}
          {FORMAT_LABELS[tournament.format]} &middot; Bäst av{" "}
          {tournament.setsPerMatch}
        </p>
      </div>

      {/* Draft: Add Players */}
      {tournament.status === "DRAFT" && isOwner && (
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">
            Spelare ({tournament.players.length})
          </h2>

          <form onSubmit={addPlayer} className="flex gap-3 mb-4">
            <input
              placeholder="Spelarnamn"
              value={newPlayer.name}
              onChange={(e) =>
                setNewPlayer({ ...newPlayer, name: e.target.value })
              }
              className="flex-1 border border-gray-300 rounded-lg px-3 py-2 text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <input
              type="number"
              placeholder="Ranking"
              value={newPlayer.ranking || ""}
              onChange={(e) =>
                setNewPlayer({
                  ...newPlayer,
                  ranking: Number(e.target.value),
                })
              }
              className="w-24 border border-gray-300 rounded-lg px-3 py-2 text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <button
              type="submit"
              className="bg-blue-600 text-white px-4 py-2 rounded-lg font-medium hover:bg-blue-700"
            >
              Lägg till
            </button>
          </form>

          {tournament.players.length > 0 && (
            <div className="space-y-2 mb-4">
              {tournament.players.map((p) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between py-2 px-3 bg-gray-50 rounded-lg"
                >
                  <span className="text-gray-900">
                    {p.name}{" "}
                    {p.ranking > 0 && (
                      <span className="text-gray-500 text-sm">
                        (ranking: {p.ranking})
                      </span>
                    )}
                  </span>
                  <button
                    onClick={() => removePlayer(p.id)}
                    className="text-red-500 hover:text-red-700 text-sm"
                  >
                    Ta bort
                  </button>
                </div>
              ))}
            </div>
          )}

          {tournament.players.length >= 2 && (
            <button
              onClick={generateTournament}
              className="bg-green-600 text-white px-6 py-2 rounded-lg font-medium hover:bg-green-700"
            >
              Starta turnering
            </button>
          )}
        </div>
      )}

      {/* Group Standings */}
      {standings.length > 0 && (
        <div className="space-y-4">
          <h2 className="text-lg font-semibold text-gray-900">
            Gruppställningar
          </h2>
          <div className="grid gap-4 md:grid-cols-2">
            {standings.map((gs) => (
              <GroupTable
                key={gs.groupId}
                groupName={gs.groupName}
                standings={gs.standings}
              />
            ))}
          </div>
        </div>
      )}

      {/* Group Matches */}
      {tournament.groups.length > 0 && (
        <div className="space-y-4">
          <h2 className="text-lg font-semibold text-gray-900">
            Gruppspelsmatcher
          </h2>
          <div className="grid gap-4 md:grid-cols-2">
            {tournament.groups.map((group) => (
              <div key={group.id}>
                <h3 className="font-medium text-gray-700 mb-2">
                  {group.name}
                </h3>
                <div className="space-y-2">
                  {group.matches.map((match) => (
                    <MatchCard
                      key={match.id}
                      match={match}
                      tournamentId={tournament.id}
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Knockout Brackets */}
      {knockoutAMatches.length > 0 && (
        <div className="space-y-4">
          <h2 className="text-lg font-semibold text-gray-900">Slutspel</h2>
          <BracketView
            matches={knockoutAMatches}
            title="A-slutspel"
            onMatchClick={(matchId) =>
              router.push(`/tournaments/${id}/match/${matchId}`)
            }
          />
          {knockoutBMatches.length > 0 && (
            <BracketView
              matches={knockoutBMatches}
              title="B-slutspel"
              onMatchClick={(matchId) =>
                router.push(`/tournaments/${id}/match/${matchId}`)
              }
            />
          )}
        </div>
      )}
    </div>
  );
}
