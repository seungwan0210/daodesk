"use client";

import Link from "next/link";
import { FadeUp } from "@/components/FadeUp";
import { PhotoFrame } from "@/components/PhotoFrame";
import { SlideRail } from "@/components/SlideRail";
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

  return (
    <FadeUp className="py-8 sm:py-14">
      <h1 className="text-4xl font-medium tracking-tight">{t.nav.tournaments}</h1>
      <section className="mt-12">
        <h2 className="text-2xl font-medium tracking-tight">{t.pages.openTournaments}</h2>
        <p className="mt-2 text-sm text-[#8a8a8a]">{t.pages.openTournamentsText}</p>
        {open.length === 0 ? (
          <p className="mt-8 text-sm text-[#8a8a8a]">{t.pages.noOpenTournaments}</p>
        ) : (
          <div className="mt-8">
            <SlideRail>
              {open.map((item) => (
                <li key={item.id} className="w-[82%] shrink-0 snap-start sm:w-[48%] lg:w-[32%]">
                  <TournamentSlide item={item} href={`/tournaments/${item.id}`} status={t.status[item.status]} />
                </li>
              ))}
            </SlideRail>
          </div>
        )}
      </section>
      <section className="mt-16 border-t border-[#eaeaea] pt-14">
        <div className="flex items-end justify-between gap-4">
          <h2 className="text-2xl font-medium tracking-tight">{t.pages.pastTournaments}</h2>
          <p className="text-[11px] tracking-[0.16em] text-[#8a8a8a]">{t.pages.pastCount.replace("{n}", String(past.length))}</p>
        </div>
        {past.length === 0 ? (
          <p className="mt-8 text-sm text-[#8a8a8a]">{t.pages.noPastTournaments}</p>
        ) : (
          <div className="mt-8">
            <SlideRail>
              {past.map((item) => (
                <li key={item.id} className="w-[82%] shrink-0 snap-start sm:w-[48%] lg:w-[32%]">
                  <TournamentSlide item={item} href={`/tournaments/${item.id}`} status={t.pages.pastTournaments} />
                </li>
              ))}
            </SlideRail>
          </div>
        )}
      </section>
    </FadeUp>
  );
}

function TournamentSlide({ item, href, status }: { item: Tournament; href: string; status: string }) {
  const { locale, t } = useLocale();
  const deadline = formatDeadline(item.deadlineAt, locale);
  return (
    <Link href={href} className="group block">
      <PhotoFrame src={item.coverImage} alt={item.title} />
      <p className="mt-4 text-[11px] tracking-[0.18em]">{status}</p>
      <p className="mt-2 text-xl font-medium group-hover:underline">{item.title}</p>
      <p className="mt-2 text-sm text-[#6d6d6d]">
        {item.dateLabel}
        {deadline ? ` · ${t.labels.closes} ${deadline}` : ""}
      </p>
    </Link>
  );
}
