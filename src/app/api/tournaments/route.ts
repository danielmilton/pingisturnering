import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const tournaments = await prisma.tournament.findMany({
    include: { user: { select: { name: true } }, _count: { select: { players: true } } },
    orderBy: { date: "desc" },
  });
  return NextResponse.json(tournaments);
}

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return NextResponse.json({ error: "Ej inloggad" }, { status: 401 });
  }

  const { name, date, format, setsPerMatch } = await req.json();

  if (!name || !date || !format) {
    return NextResponse.json({ error: "Namn, datum och format krävs" }, { status: 400 });
  }

  const tournament = await prisma.tournament.create({
    data: {
      name,
      date: new Date(date),
      format,
      setsPerMatch: setsPerMatch || 5,
      userId: (session.user as { id: string }).id,
    },
  });

  return NextResponse.json(tournament);
}
