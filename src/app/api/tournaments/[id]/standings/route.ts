import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { calculateGroupStandings } from "@/lib/rules/groupStandings";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const tournament = await prisma.tournament.findUnique({
    where: { id },
    include: {
      groups: {
        include: {
          players: { include: { player: true } },
          matches: {
            include: { sets: true },
          },
        },
      },
    },
  });

  if (!tournament) {
    return NextResponse.json({ error: "Turnering hittades inte" }, { status: 404 });
  }

  const groupStandings = tournament.groups.map((group) => {
    const players = group.players.map((gp) => ({
      id: gp.player.id,
      name: gp.player.name,
    }));

    const matches = group.matches.map((m) => ({
      player1Id: m.player1Id || "",
      player2Id: m.player2Id || "",
      winnerId: m.winnerId,
      walkover: m.walkover,
      sets: m.sets.map((s) => ({
        player1Score: s.player1Score,
        player2Score: s.player2Score,
      })),
      setsPerMatch: tournament.setsPerMatch,
    }));

    return {
      groupId: group.id,
      groupName: group.name,
      standings: calculateGroupStandings(players, matches),
    };
  });

  return NextResponse.json(groupStandings);
}
