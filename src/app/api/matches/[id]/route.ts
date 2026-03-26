import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getMatchWinner } from "@/lib/rules/scoring";

export async function PUT(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return NextResponse.json({ error: "Ej inloggad" }, { status: 401 });
  }

  const { id } = await params;
  const { sets, walkover, winnerId } = await req.json();

  const match = await prisma.match.findUnique({
    where: { id },
    include: { tournament: true },
  });

  if (!match) {
    return NextResponse.json({ error: "Match hittades inte" }, { status: 404 });
  }

  if (walkover && winnerId) {
    await prisma.match.update({
      where: { id },
      data: { walkover: true, winnerId },
    });
    return NextResponse.json({ success: true });
  }

  if (!sets || !Array.isArray(sets)) {
    return NextResponse.json({ error: "Set-resultat krävs" }, { status: 400 });
  }

  // Delete existing sets
  await prisma.gameSet.deleteMany({ where: { matchId: id } });

  // Create new sets
  for (let i = 0; i < sets.length; i++) {
    await prisma.gameSet.create({
      data: {
        matchId: id,
        setNumber: i + 1,
        player1Score: sets[i].player1Score,
        player2Score: sets[i].player2Score,
      },
    });
  }

  // Determine winner
  const matchWinner = getMatchWinner(sets, match.tournament.setsPerMatch);
  let matchWinnerId: string | null = null;

  if (matchWinner === 1) matchWinnerId = match.player1Id;
  if (matchWinner === 2) matchWinnerId = match.player2Id;

  await prisma.match.update({
    where: { id },
    data: { winnerId: matchWinnerId },
  });

  // If knockout match, advance winner to next round
  if (
    matchWinnerId &&
    (match.stage === "KNOCKOUT_A" || match.stage === "KNOCKOUT_B") &&
    match.bracketRound &&
    match.bracketRound > 1
  ) {
    const nextRound = match.bracketRound / 2;
    const nextPosition = Math.ceil((match.bracketPosition || 1) / 2);
    const isPlayer1 = (match.bracketPosition || 1) % 2 === 1;

    const nextMatch = await prisma.match.findFirst({
      where: {
        tournamentId: match.tournamentId,
        stage: match.stage,
        bracketRound: nextRound,
        bracketPosition: nextPosition,
      },
    });

    if (nextMatch) {
      await prisma.match.update({
        where: { id: nextMatch.id },
        data: isPlayer1
          ? { player1Id: matchWinnerId }
          : { player2Id: matchWinnerId },
      });
    }
  }

  return NextResponse.json({ success: true, winnerId: matchWinnerId });
}
