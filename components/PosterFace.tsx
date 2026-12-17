"use client";

import { useLocale } from "@/components/useLocale";
import type { Tournament, TournamentAccent } from "@/types";

const wash: Record<TournamentAccent, string> = {
  red: "from-red/10 to-white",
  blue: "from-blue/10 to-white",
  amber: "from-amber/20 to-white",
};

const statusStyle: Record<Tournament["status"], string> = {
  예정: "border-clay text-clay",
  모집중: "border-blue text-blue",
  마감임박: "border-red text-red",
  마감: "border-[#111111] text-[#111111]",
  종료: "border-line text-muted",
};

export function PosterFace({
  tournament,
  showTitle = false,
}: {
  tournament: Tournament;
  showTitle?: boolean;
}) {
  const { t } = useLocale();

  return (
    <div
      className={`relative overflow-hidden border-b border-line bg-gradient-to-br ${wash[tournament.accent]} ${
        showTitle ? "min-h-36" : "min-h-16"
      }`}
    >
      <div className="relative z-10 flex items-start justify-end gap-3 p-4">
        <span className={`rounded-full border bg-white px-2.5 py-1 text-xs font-bold ${statusStyle[tournament.status]}`}>
          {t.status[tournament.status]}
        </span>
      </div>
      {showTitle ? (
        <div className="relative px-4 pb-4">
          <p className="text-2xl font-black leading-tight">{tournament.title}</p>
        </div>
      ) : null}
    </div>
  );
}
