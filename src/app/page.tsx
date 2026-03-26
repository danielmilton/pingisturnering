import Link from "next/link";
import { prisma } from "@/lib/prisma";
import NavAuth from "@/components/NavAuth";

const FORMAT_LABELS: Record<string, string> = {
  SINGLE_ELIMINATION: "Utslagsspel",
  GROUP_AND_KNOCKOUT: "Gruppspel + Slutspel",
  ROUND_ROBIN: "Round-robin",
};

const STATUS_LABELS: Record<string, string> = {
  DRAFT: "Utkast",
  GROUP_STAGE: "Gruppspel",
  KNOCKOUT: "Slutspel",
  FINISHED: "Avslutad",
};

export const dynamic = "force-dynamic";

export default async function Home() {
  const tournaments = await prisma.tournament.findMany({
    include: {
      user: { select: { name: true } },
      _count: { select: { players: true } },
    },
    orderBy: { date: "desc" },
  });

  return (
    <>
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Turneringar</h1>
          <p className="text-gray-500 mt-1">
            Bordtennisturneringar enligt SBTF:s regler
          </p>
        </div>
        <NavAuth />
      </div>

      {tournaments.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-xl border border-gray-200">
          <h2 className="text-xl font-semibold text-gray-700 mb-2">
            Inga turneringar
          </h2>
          <p className="text-gray-500 mb-6">
            Logga in och skapa din första turnering
          </p>
          <Link
            href="/register"
            className="bg-blue-600 text-white px-6 py-3 rounded-lg font-medium hover:bg-blue-700"
          >
            Kom igång
          </Link>
        </div>
      ) : (
        <div className="grid gap-4">
          {tournaments.map((t) => (
            <Link
              key={t.id}
              href={`/tournaments/${t.id}`}
              className="block bg-white rounded-xl border border-gray-200 p-6 hover:border-blue-300 hover:shadow-sm transition-all"
            >
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-semibold text-gray-900">
                    {t.name}
                  </h2>
                  <p className="text-sm text-gray-500 mt-1">
                    {new Date(t.date).toLocaleDateString("sv-SE")} &middot;{" "}
                    {FORMAT_LABELS[t.format] || t.format} &middot;{" "}
                    {t._count.players} spelare &middot; Arrangör: {t.user.name}
                  </p>
                </div>
                <span
                  className={`px-3 py-1 rounded-full text-xs font-medium ${
                    t.status === "FINISHED"
                      ? "bg-green-100 text-green-700"
                      : t.status === "DRAFT"
                        ? "bg-gray-100 text-gray-600"
                        : "bg-blue-100 text-blue-700"
                  }`}
                >
                  {STATUS_LABELS[t.status] || t.status}
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </>
  );
}
