import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  seedPlayersIntoGroups,
  calculateNumberOfGroups,
  generateGroupNames,
} from "@/lib/rules/seeding";
import { generateRoundRobinMatches } from "@/lib/rules/brackets";

export async function POST(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return NextResponse.json({ error: "Ej inloggad" }, { status: 401 });
  }

  const { id } = await params;
  const tournament = await prisma.tournament.findUnique({
    where: { id },
    include: { players: true },
  });

  if (!tournament) {
    return NextResponse.json({ error: "Turnering hittades inte" }, { status: 404 });
  }

  if (tournament.players.length < 2) {
    return NextResponse.json(
      { error: "Minst 2 spelare krävs" },
      { status: 400 }
    );
  }

  // Clean up existing groups and matches
  await prisma.gameSet.deleteMany({
    where: { match: { tournamentId: id } },
  });
  await prisma.match.deleteMany({ where: { tournamentId: id } });
  await prisma.groupPlayer.deleteMany({
    where: { group: { tournamentId: id } },
  });
  await prisma.group.deleteMany({ where: { tournamentId: id } });

  const players = tournament.players;

  if (tournament.format === "SINGLE_ELIMINATION") {
    // Generate single elimination bracket directly
    const sorted = [...players].sort((a, b) => b.ranking - a.ranking);
    const bracketSize = nextPowerOf2(sorted.length);
    const firstRound = bracketSize / 2;

    for (let i = 0; i < firstRound; i++) {
      const p1 = sorted[i * 2] || null;
      const p2 = sorted[i * 2 + 1] || null;

      await prisma.match.create({
        data: {
          tournamentId: id,
          player1Id: p1?.id || null,
          player2Id: p2?.id || null,
          stage: "KNOCKOUT_A",
          bracketRound: firstRound,
          bracketPosition: i + 1,
          // Auto-win for byes
          winnerId: p1 && !p2 ? p1.id : !p1 && p2 ? p2.id : null,
          walkover: (p1 && !p2) || (!p1 && p2) ? true : false,
        },
      });
    }

    // Generate empty matches for subsequent rounds
    for (let r = firstRound / 2; r >= 1; r = r / 2) {
      for (let p = 1; p <= r; p++) {
        await prisma.match.create({
          data: {
            tournamentId: id,
            stage: "KNOCKOUT_A",
            bracketRound: r,
            bracketPosition: p,
          },
        });
      }
    }

    await prisma.tournament.update({
      where: { id },
      data: { status: "KNOCKOUT" },
    });
  } else if (
    tournament.format === "GROUP_AND_KNOCKOUT" ||
    tournament.format === "ROUND_ROBIN"
  ) {
    const numGroups =
      tournament.format === "ROUND_ROBIN"
        ? 1
        : calculateNumberOfGroups(players.length);
    const groupNames = generateGroupNames(numGroups);
    const seededGroups = seedPlayersIntoGroups(players, numGroups);

    for (let gi = 0; gi < numGroups; gi++) {
      const group = await prisma.group.create({
        data: { name: groupNames[gi], tournamentId: id },
      });

      // Add players to group
      for (const player of seededGroups[gi]) {
        await prisma.groupPlayer.create({
          data: { groupId: group.id, playerId: player.id },
        });
      }

      // Generate round-robin matches within group
      const playerIds = seededGroups[gi].map((p) => p.id);
      const matchPairs = generateRoundRobinMatches(playerIds);

      for (const pair of matchPairs) {
        await prisma.match.create({
          data: {
            tournamentId: id,
            player1Id: pair.player1Id,
            player2Id: pair.player2Id,
            stage: "GROUP",
            groupId: group.id,
          },
        });
      }
    }

    await prisma.tournament.update({
      where: { id },
      data: { status: "GROUP_STAGE" },
    });
  }

  return NextResponse.json({ success: true });
}

function nextPowerOf2(n: number): number {
  let p = 1;
  while (p < n) p *= 2;
  return p;
}
