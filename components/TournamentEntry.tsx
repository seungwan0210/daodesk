"use client";

import Link from "next/link";
import { AssetView } from "@/components/AssetView";
import { EntryForm } from "@/components/EntryForm";
import { backdropImage, HeroBackdrop } from "@/components/HeroBackdrop";
import { FadeUp } from "@/components/FadeUp";
import { NoticeCallout } from "@/components/NoticeCallout";
import { useLocale } from "@/components/useLocale";
import { useEntries } from "@/components/useEntries";
import { useNow } from "@/components/useNow";
import { useSiteSettings } from "@/components/useSiteSettings";
import { SketchGallery } from "@/components/SketchGallery";
import { localizeTournament } from "@/lib/localize";
import { applyTournamentOverrides } from "@/lib/site-settings";
import { closeReason, registrationStatus } from "@/lib/capacity";
import { closeCopy } from "@/lib/form-copy";
import { localeLabels, type Locale } from "@/data/i18n";
import { acceptsEntries, formatDeadline, formatEventDay, hasSchedule, liveStatus } from "@/lib/tournament-status";
import type { Entry, Tournament } from "@/types";

export function TournamentEntry({ id, source }: { id: string; source: Tournament | null }) {
  const { locale, setLocale, t } = useLocale();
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
        <Link href="/tournaments" className="mt-6 inline-block text-sm hover:underline">
          {t.pages.backToTournaments}
        </Link>
      </div>
    );
  }

  const scene = backdropImage(tournament.backgroundImage, tournament.coverImage);
  const hero = Boolean(scene);
  const photos = contentPhotos(tournament);
  const ended = tournament.status === "종료";

  return (
    <FadeUp>
      <HeroBackdrop
        src={scene}
        after={
          <>
            <div className="mt-12 grid items-start gap-10 lg:grid-cols-[minmax(0,1fr)_300px]">
              <div>
                <dl className="max-w-xl space-y-3 text-sm">
                  <Fact label={t.labels.schedule} value={tournament.dateLabel} />
                  <Fact label={t.labels.entryOpens} value={formatDeadline(tournament.entryOpensAt, locale)} />
                  <Fact label={t.labels.entryCloses} value={formatDeadline(tournament.deadlineAt, locale)} />
                  <Fact label={t.labels.eventDay} value={formatEventDay(tournament.eventAt, locale)} />
                  <Fact label={t.labels.place} value={tournament.place} />
                </dl>
                {locale === "ko" ? (
                  <NoticeCallout tournamentId={tournament.id} fallback={tournament.notice} />
                ) : tournament.notice ? (
                  <p className="mt-8 max-w-xl text-sm leading-7 text-[#111111]">{tournament.notice}</p>
                ) : null}
                {photos.length > 0 ? (
                  <div className="mt-8 space-y-4">
                    {photos.map((src) => (
                      <AssetView key={src} src={src} alt={tournament.title} className="block h-auto w-full bg-[#f7f7f7] object-contain" />
                    ))}
                  </div>
                ) : hero ? null : (
                  <div className="mt-8 flex aspect-[3/4] items-end bg-[#f7f7f7] p-8">
                    <p className="text-4xl font-medium leading-tight">{tournament.title}</p>
                  </div>
                )}
              </div>
              <aside className="relative z-20 bg-white p-5 pb-8 lg:sticky lg:top-36 lg:self-start lg:border-l lg:border-[#eaeaea] lg:pb-5 lg:pl-8">
                {!scheduleReady ? (
                  <p className="text-sm leading-6 text-[#8a8a8a]">{t.labels.checkingSchedule}</p>
                ) : ended ? (
                  <p className="border border-[#eaeaea] bg-[#f7f7f7] p-4 text-sm leading-6">{t.labels.endedEvent}</p>
                ) : acceptsEntries(tournament.status) ? (
                  <EntryForm tournament={dated ?? tournament} />
                ) : (
                  <EntryClosed tournament={dated ?? tournament} entries={storedEntries ?? []} now={now} />
                )}
                <Link href="/entries" className="btn-secondary mt-4">
                  {t.nav.entries}
                </Link>
              </aside>
            </div>
            {ended ? <SketchGallery tournament={tournament} embedded /> : null}
          </>
        }
      >
        <div className="flex flex-wrap items-center justify-between gap-4">
          <Link href="/tournaments" className={hero ? "text-hit text-hit-on-dark text-[11px] tracking-[0.18em]" : "text-hit text-[11px] tracking-[0.18em]"}>
            {t.pages.backToTournaments}
          </Link>
          <div className="flex gap-3 text-[11px] tracking-[0.16em]" role="group" aria-label={t.header.language}>
            {(["ko", "en", "ja"] as const).map((code) => (
              <button
                key={code}
                type="button"
                aria-pressed={locale === code}
                onClick={() => setLocale(code as Locale)}
                className={hero ? "text-hit text-hit-on-dark" : "text-hit"}
              >
                {localeLabels[code]}
              </button>
            ))}
          </div>
        </div>
        <p className={hero ? "mt-10 text-[11px] tracking-[0.18em] text-white/80" : "mt-10 text-[11px] tracking-[0.18em]"}>{t.status[tournament.status]}</p>
        <h1 className="mt-2 max-w-4xl text-4xl font-medium tracking-tight sm:text-6xl">{tournament.title}</h1>
        {tournament.summary ? <p className={hero ? "mt-4 max-w-xl text-sm leading-7 text-white/85" : "mt-4 max-w-xl text-sm leading-7 text-[#6d6d6d]"}>{tournament.summary}</p> : null}
      </HeroBackdrop>
    </FadeUp>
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
    <div className="flex justify-between gap-6 border-b border-[#eaeaea] pb-3">
      <dt className="text-[#8a8a8a]">{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}
