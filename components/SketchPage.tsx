"use client";

import Link from "next/link";
import { backdropImage, HeroBackdrop } from "@/components/HeroBackdrop";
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

  const scene = backdropImage(tournament.backgroundImage, tournament.coverImage);
  if (!scene) return <SketchGallery tournament={tournament} />;

  return (
    <HeroBackdrop src={scene} after={<SketchGallery tournament={tournament} embedded />}>
      <Link href="/tournaments" className="text-[11px] tracking-[0.18em] text-white/75 hover:text-white">
        {t.pages.backToTournaments}
      </Link>
      <p className="mt-8 text-[11px] tracking-[0.18em] text-white/70">{t.sketch.eyebrow}</p>
      <h1 className="mt-3 max-w-4xl text-4xl font-medium tracking-tight sm:text-6xl">{tournament.title}</h1>
    </HeroBackdrop>
  );
}
