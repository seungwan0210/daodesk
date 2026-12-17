"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AssetView } from "@/components/AssetView";
import { FadeUp } from "@/components/FadeUp";
import { useLocale } from "@/components/useLocale";
import { SKETCH_EVENT, loadSketches, type SketchPhoto } from "@/lib/sketches";
import { formatDeadline } from "@/lib/tournament-status";
import type { Tournament } from "@/types";

export function SketchGallery({ tournament, embedded = false }: { tournament: Tournament; embedded?: boolean }) {
  const { locale, t } = useLocale();
  const [photos, setPhotos] = useState<SketchPhoto[]>([]);

  useEffect(() => {
    const sync = () => setPhotos(loadSketches(tournament.id));
    sync();
    window.addEventListener(SKETCH_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(SKETCH_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, [tournament.id]);

  const deadline = formatDeadline(tournament.deadlineAt, locale);

  const shots = (
    <>
      {embedded ? <h2 className="mt-16 text-2xl font-medium">{t.sketch.title}</h2> : null}
      {photos.length === 0 ? (
        <p className={embedded ? "mt-4 text-sm text-[#8a8a8a]" : "mt-12 text-sm text-[#8a8a8a]"}>{t.sketch.empty}</p>
      ) : (
        <ul className={`${embedded ? "mt-6" : "mt-12"} grid gap-3 sm:grid-cols-2 lg:grid-cols-3`}>
          {photos.map((photo) => (
            <li key={photo.id} className="media-frame relative aspect-[4/3]">
              <AssetView src={photo.src} alt="" className="absolute inset-0 h-full w-full object-contain" />
            </li>
          ))}
        </ul>
      )}
    </>
  );

  if (embedded) return shots;

  return (
    <FadeUp className="py-14">
      <Link href="/tournaments" className="text-hit text-[11px] tracking-[0.18em]">
        {t.pages.backToTournaments}
      </Link>
      <p className="mt-6 text-[11px] tracking-[0.18em] text-[#8a8a8a]">{t.sketch.eyebrow}</p>
      <h1 className="mt-3 text-4xl font-medium tracking-tight">{tournament.title}</h1>
      <p className="mt-3 text-sm text-[#6d6d6d]">
        {tournament.dateLabel}
        {deadline ? ` · ${t.labels.closes} ${deadline}` : ""}
      </p>
      {shots}
    </FadeUp>
  );
}
