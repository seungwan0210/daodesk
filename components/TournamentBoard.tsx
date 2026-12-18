"use client";

import { useState } from "react";
import Link from "next/link";
import { AssetView } from "@/components/AssetView";
import { Placeholder } from "@/components/Placeholder";
import { ghostButtonClass, primaryButtonClass } from "@/components/formStyles";
import { useLocale } from "@/components/useLocale";
import { useEntries } from "@/components/useEntries";
import { useNow } from "@/components/useNow";
import { useSiteSettings } from "@/components/useSiteSettings";
import { registrationStatus } from "@/lib/capacity";
import { catalogTournaments } from "@/lib/catalog";
import { formatDeadline } from "@/lib/tournament-status";
import type { Tournament } from "@/types";

export function TournamentBoard() {
  const { settings } = useSiteSettings();
  const { locale, t } = useLocale();
  const now = useNow();
  const storedEntries = useEntries();
  const list = catalogTournaments(settings, locale, now).map((item) => ({
    ...item,
    status: registrationStatus(item, storedEntries ?? [], now, storedEntries != null),
  }));
  const open = list.filter((item) => item.status !== "종료");
  const past = list.filter((item) => item.status === "종료");
  const [view, setView] = useState<"open" | "past">("open");
  const showingPast = view === "past";
  const visible = showingPast ? past : open;

  return (
    <div className="py-8 sm:py-14">
      <h1 className="text-center text-3xl font-medium tracking-tight">{t.nav.tournaments}</h1>
      <div className="mt-8 flex justify-center gap-2" role="tablist" aria-label={t.nav.tournaments}>
        <button
          type="button"
          role="tab"
          aria-selected={!showingPast}
          className={showingPast ? ghostButtonClass : "btn-solid"}
          onClick={() => setView("open")}
        >
          {t.pages.openTournaments}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={showingPast}
          className={showingPast ? "btn-solid" : ghostButtonClass}
          onClick={() => setView("past")}
        >
          {t.pages.pastTournaments}
        </button>
      </div>
      <p className="mx-auto mt-4 max-w-xl text-center text-sm text-[#8a8a8a]">
        {showingPast ? t.pages.pastSketchNote : t.pages.openTournamentsText}
      </p>
      {visible.length === 0 ? (
        <p className="mt-8 text-center text-sm text-[#8a8a8a]">{showingPast ? t.pages.noPastTournaments : t.pages.noOpenTournaments}</p>
      ) : (
        <ul className="mt-8 grid gap-4 lg:grid-cols-3">
          {visible.map((item) => (
            <li key={item.id} className="h-full">
              <TournamentCard
                item={item}
                href={`/tournaments/${item.id}`}
                status={showingPast ? t.sketch.title : t.status[item.status]}
              />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function TournamentCard({ item, href, status }: { item: Tournament; href: string; status: string }) {
  const { locale, t } = useLocale();
  const deadline = formatDeadline(item.deadlineAt, locale);
  return (
    <Link href={href} className="flex h-full flex-col rounded-[22px] bg-[#f5f5f7] px-5 pb-6 pt-6 text-center">
      <p className="text-xs text-[#6e6e73]">{status}</p>
      <p className="mt-2 line-clamp-2 min-h-[3.25rem] text-xl font-medium leading-snug">{item.title}</p>
      <p className="mt-2 line-clamp-2 min-h-[2.5rem] text-sm text-[#6e6e73]">
        {item.dateLabel}
        {deadline ? ` · ${t.labels.closes} ${deadline}` : ""}
      </p>
      <div className="relative mt-6 aspect-[3/4] overflow-hidden bg-[#ececf0]">
        {item.coverImage ? (
          <AssetView src={item.coverImage} alt={item.title} className="absolute inset-0 h-full w-full object-cover object-top" />
        ) : (
          <Placeholder label={item.title} className="absolute inset-0" />
        )}
      </div>
      <span className="mt-auto flex justify-center pt-6">
        <span className={primaryButtonClass}>{t.home.learnMore}</span>
      </span>
    </Link>
  );
}
