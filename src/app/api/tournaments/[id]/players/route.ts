import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return NextResponse.json({ error: "Ej inloggad" }, { status: 401 });
  }

  const { id } = await params;
  const { name, ranking } = await req.json();

  if (!name) {
    return NextResponse.json({ error: "Namn krävs" }, { status: 400 });
  }

  const player = await prisma.player.create({
    data: { name, ranking: ranking || 0, tournamentId: id },
  });

  return NextResponse.json(player);
}

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return NextResponse.json({ error: "Ej inloggad" }, { status: 401 });
  }

  const { id } = await params;
  const { playerId } = await req.json();

  await prisma.player.delete({ where: { id: playerId, tournamentId: id } });
  return NextResponse.json({ success: true });
}
