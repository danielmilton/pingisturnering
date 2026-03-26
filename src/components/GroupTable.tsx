"use client";

import type { PlayerStanding } from "@/lib/rules/groupStandings";

interface GroupTableProps {
  groupName: string;
  standings: PlayerStanding[];
  advanceCount?: number;
}

export default function GroupTable({
  groupName,
  standings,
  advanceCount = 2,
}: GroupTableProps) {
  return (
    <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
      <div className="px-4 py-3 bg-gray-50 border-b border-gray-200">
        <h3 className="font-semibold text-gray-900">{groupName}</h3>
      </div>
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-gray-100 text-gray-500">
            <th className="px-4 py-2 text-left">#</th>
            <th className="px-4 py-2 text-left">Spelare</th>
            <th className="px-4 py-2 text-center">S</th>
            <th className="px-4 py-2 text-center">V</th>
            <th className="px-4 py-2 text-center">F</th>
            <th className="px-4 py-2 text-center">Poäng</th>
            <th className="px-4 py-2 text-center">Set</th>
            <th className="px-4 py-2 text-center">Bollar</th>
          </tr>
        </thead>
        <tbody>
          {standings.map((s, i) => (
            <tr
              key={s.playerId}
              className={`border-b border-gray-50 ${
                i < advanceCount ? "bg-green-50" : ""
              }`}
            >
              <td className="px-4 py-2 font-medium text-gray-600">
                {s.position}
              </td>
              <td className="px-4 py-2 font-medium text-gray-900">
                {s.playerName}
              </td>
              <td className="px-4 py-2 text-center text-gray-600">
                {s.matchesPlayed}
              </td>
              <td className="px-4 py-2 text-center text-green-600 font-medium">
                {s.matchesWon}
              </td>
              <td className="px-4 py-2 text-center text-red-600">
                {s.matchesLost}
              </td>
              <td className="px-4 py-2 text-center font-bold text-gray-900">
                {s.matchPoints}
              </td>
              <td className="px-4 py-2 text-center text-gray-600">
                {s.setsWon}-{s.setsLost}
              </td>
              <td className="px-4 py-2 text-center text-gray-600">
                {s.pointsWon}-{s.pointsLost}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
