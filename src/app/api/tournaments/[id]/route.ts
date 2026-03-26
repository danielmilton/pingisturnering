import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const tournament = await prisma.tournament.findUnique({
    where: { id },
    include: {
      players: { orderBy: { ranking: "desc" } },
      groups: {
        include: {
          players: { include: { player: true } },
          matches: { include: { sets: true, player1: true, player2: true, winner: true } },
        },
      },
      matches: {
        include: { sets: true, player1: true, player2: true, winner: true },
        orderBy: { createdAt: "asc" },
      },
      user: { select: { name: true } },
    },
  });

  if (!tournament) {
    return NextResponse.json({ error: "Turnering hittades inte" }, { status: 404 });
  }

  return NextResponse.json(tournament);
}
