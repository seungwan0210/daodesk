"use client";

import Link from "next/link";
import { AssetView } from "@/components/AssetView";
import { EntryForm } from "@/components/EntryForm";
import { NoticeCallout } from "@/components/NoticeCallout";
import { useLocale } from "@/components/useLocale";
import { useEntries } from "@/components/useEntries";
import { useNow } from "@/components/useNow";
import { useSiteSettings } from "@/components/useSiteSettings";
import { PodiumBoard } from "@/components/PodiumBoard";
import { SketchGallery } from "@/components/SketchGallery";
import { localizeTournament } from "@/lib/localize";
import { applyTournamentOverrides } from "@/lib/site-settings";
import { closeReason, registrationStatus } from "@/lib/capacity";
import { closeCopy } from "@/lib/form-copy";
import { acceptsEntries, formatDeadline, formatEventDay, hasSchedule, liveStatus } from "@/lib/tournament-status";
import type { Entry, Tournament } from "@/types";

export function TournamentEntry({ id, source }: { id: string; source: Tournament | null }) {
  const { locale, t } = useLocale();
  const { settings, ready } = useSiteSettings();
  const now = useNow();
  const storedEntries = useEntries();
  const raw = source
    ? applyTournamentOverrides([source], settings)[0]
    : settings.createdTournaments.find((item) => item.id === id);
  const found = raw ? localizeTournament(raw, locale) : undefined;
  const dated = found ? { ...found, status: liveStatus(found, now) } : undefined;
  const tournament = dated
    ? { ...dated, status: registrationStatus(dated, storedEntries ?? [], now, storedEntries != null) }
    : undefined;
  const scheduleReady = !found || !hasSchedule(found) || now != null;

  if (!source && !ready) return null;

  if (!tournament) {
    return (
      <div className="py-16">
        <p className="text-2xl font-medium">{t.labels.missingTournament}</p>
        <Link href="/tournaments" className="btn-secondary mt-6">
          {t.pages.backToTournaments}
        </Link>
      </div>
    );
  }

  const photos = contentPhotos(tournament);
  const ended = tournament.status === "종료";
  if (ended) {
    return (
      <div className="py-8 sm:py-10">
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
  const entry = (
    <>
      {!scheduleReady ? (
        <p className="text-sm leading-6 text-[#8a8a8a]">{t.labels.checkingSchedule}</p>
      ) : acceptsEntries(tournament.status) ? (
        <EntryForm tournament={dated ?? tournament} />
      ) : (
        <EntryClosed tournament={dated ?? tournament} entries={storedEntries ?? []} now={now} />
      )}
      <Link href="/entries" className="btn-secondary mt-4">
        {t.nav.entries}
      </Link>
    </>
  );

  return (
    <div className="detail-page py-8 sm:py-10">
      <Link href="/tournaments" className="btn-secondary w-fit">
        {t.pages.backToTournaments}
      </Link>
      <div className="mt-6 flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <h1 className="text-3xl font-medium tracking-tight">{tournament.title}</h1>
        <p className="text-sm text-[#6e6e73]">{t.status[tournament.status]}</p>
      </div>
      {tournament.summary ? <p className="mt-3 max-w-xl text-sm leading-6 text-[#6e6e73]">{tournament.summary}</p> : null}
      <div className="detail-split mt-8 grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
        <aside className="detail-pane order-1 rounded-[22px] bg-[#f5f5f7] p-5 lg:order-2">{entry}</aside>
        <div className="detail-pane order-2 space-y-4 lg:order-1">
          <dl className="rounded-[22px] bg-[#f5f5f7] p-5 text-sm">
            <Fact label={t.labels.schedule} value={tournament.dateLabel} />
            <Fact label={t.labels.entryOpens} value={formatDeadline(tournament.entryOpensAt, locale)} />
            <Fact label={t.labels.entryCloses} value={formatDeadline(tournament.deadlineAt, locale)} />
            <Fact label={t.labels.eventDay} value={formatEventDay(tournament.eventAt, locale)} />
            <Fact label={t.labels.place} value={tournament.place} />
          </dl>
          {locale === "ko" ? (
            <NoticeCallout tournamentId={tournament.id} fallback={tournament.notice} />
          ) : tournament.notice ? (
            <p className="rounded-[22px] bg-[#f5f5f7] p-5 text-sm leading-6">{tournament.notice}</p>
          ) : null}
          {photos.map((src) => (
            <div key={src} className="overflow-hidden rounded-[22px] bg-[#f5f5f7] p-3">
              <AssetView src={src} alt={tournament.title} className="detail-photo block h-auto w-full" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function contentPhotos(tournament: Tournament) {
  const cover = tournament.coverImage?.trim();
  const background = tournament.backgroundImage?.trim();
  const list = [...(tournament.gallery ?? []), tournament.detailImage];
  return list.filter((item, index): item is string => Boolean(item) && item !== cover && item !== background && list.indexOf(item) === index);
}

function EntryClosed({ tournament, entries, now }: { tournament: Tournament; entries: Entry[]; now: number | null }) {
  const { locale, t } = useLocale();
  const opens = formatDeadline(tournament.entryOpensAt, locale);
  const reason = closeReason(tournament, entries, now);
  const message = closeCopy(t.form, reason, opens);
  return (
    <div>
      <h3 className="text-lg font-medium">{t.form.title}</h3>
      <p className="mt-3 border border-[#eaeaea] bg-[#f7f7f7] p-4 text-sm leading-6">{message}</p>
    </div>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  if (!value) return null;
  return (
    <div className="flex justify-between gap-6 border-b border-[#eaeaea] py-3 first:pt-0 last:border-b-0 last:pb-0">
      <dt className="text-[#8a8a8a]">{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}
