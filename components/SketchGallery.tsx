"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Placeholder } from "@/components/Placeholder";
import { FadeUp } from "@/components/FadeUp";
import { photoFileName, SaveablePhoto } from "@/components/SaveablePhoto";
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
      {embedded ? <h2 className="mt-10 text-2xl font-medium">{t.sketch.title}</h2> : null}
      {photos.length === 0 ? (
        <div className={embedded ? "mt-4" : "mt-12"}>
          <div className="aspect-[4/3] max-w-sm">
            <Placeholder label={t.sketch.empty} />
          </div>
        </div>
      ) : (
        <ul className={`${embedded ? "mt-6" : "mt-12"} grid gap-4 lg:grid-cols-3`}>
          {photos.map((photo, index) => (
            <li key={photo.id} className="rounded-[22px] bg-[#f5f5f7] p-3">
              <SaveablePhoto
                src={photo.src}
                alt={tournament.title}
                filename={photoFileName(tournament.title, index)}
                label={t.sketch.save}
              />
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
