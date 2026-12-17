"use client";

import Link from "next/link";
import { PosterFace } from "@/components/PosterFace";
import { useLocale } from "@/components/useLocale";
import type { Tournament } from "@/types";

const cardClass =
  "flex flex-col overflow-hidden rounded-2xl border border-line bg-card shadow-sm transition hover:border-ink/20";

export function TournamentCard({
  tournament,
  onApply,
  href,
}: {
  tournament: Tournament;
  onApply?: (id: string) => void;
  href?: string;
}) {
  const { t } = useLocale();
  const facts = (
    <div className="flex flex-1 flex-col p-4">
      <p className="text-sm leading-6 text-muted">{tournament.summary}</p>
      <dl className="mt-4 space-y-2 text-sm">
        <div className="flex justify-between gap-3 border-b border-line pb-2">
          <dt className="text-muted">{t.labels.schedule}</dt>
          <dd className="text-right font-semibold">{tournament.dateLabel}</dd>
        </div>
        <div className="flex justify-between gap-3 border-b border-line pb-2">
          <dt className="text-muted">{t.labels.place}</dt>
          <dd className="text-right font-semibold">{tournament.place}</dd>
        </div>
        <div className="flex justify-between gap-3">
          <dt className="text-muted">{t.labels.fee}</dt>
          <dd className="text-right font-semibold text-clay">{tournament.fee}</dd>
        </div>
      </dl>
      {href ? (
        <span className="mt-4 block w-full rounded-full bg-red py-3 text-center text-sm font-black text-white">
          {t.labels.apply}
        </span>
      ) : (
        <button
          type="button"
          onClick={() => onApply?.(tournament.id)}
          className="mt-4 w-full rounded-full bg-red py-3 text-sm font-black text-white hover:brightness-110"
        >
          {t.labels.apply}
        </button>
      )}
    </div>
  );

  if (href) {
    return (
      <Link href={href} className={cardClass}>
        <PosterFace tournament={tournament} showTitle />
        {facts}
      </Link>
    );
  }

  return (
    <article className={cardClass}>
      <PosterFace tournament={tournament} showTitle />
      {facts}
    </article>
  );
}
