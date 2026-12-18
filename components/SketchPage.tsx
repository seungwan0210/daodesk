"use client";

import Link from "next/link";
import { PodiumBoard } from "@/components/PodiumBoard";
import { SketchGallery } from "@/components/SketchGallery";
import { useLocale } from "@/components/useLocale";
import { useNow } from "@/components/useNow";
import { useSiteSettings } from "@/components/useSiteSettings";
import { findTournament } from "@/lib/catalog";

export function SketchPage({ id, source }: { id: string; source: { id: string } | null }) {
  const { locale, t } = useLocale();
  const { settings, ready } = useSiteSettings();
  const now = useNow();
  const tournament = findTournament(settings, locale, id, now) ?? (source ? null : undefined);

  if (!ready && !tournament) return null;

  if (!tournament) {
    return (
      <div className="py-16">
        <p className="text-2xl font-medium">{t.labels.missingTournament}</p>
        <Link href="/tournaments" className="mt-6 inline-block text-sm hover:underline">
          {t.pages.backToTournaments}
        </Link>
      </div>
    );
  }

  return (
    <div className="py-8 sm:py-12">
      <Link href="/tournaments" className="btn-secondary w-fit">
        {t.pages.backToTournaments}
      </Link>
      <div className="mt-6 flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <h1 className="text-3xl font-medium tracking-tight">{tournament.title}</h1>
        <p className="text-sm text-[#6e6e73]">{t.status[tournament.status]}</p>
      </div>
      <PodiumBoard tournament={tournament} />
      <SketchGallery tournament={tournament} embedded />
    </div>
  );
}
