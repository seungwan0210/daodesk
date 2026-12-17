"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AssetView } from "@/components/AssetView";
import { FadeUp } from "@/components/FadeUp";
import { MainPlayer } from "@/components/MainPlayer";
import { NoticeSlide } from "@/components/NoticeSlide";
import { PhotoFrame } from "@/components/PhotoFrame";
import { SlideRail } from "@/components/SlideRail";
import { useLocale } from "@/components/useLocale";
import { useEntries } from "@/components/useEntries";
import { useNow } from "@/components/useNow";
import { useSiteSettings } from "@/components/useSiteSettings";
import { registrationStatus } from "@/lib/capacity";
import { catalogNews, catalogSampleNews, catalogTournaments, catalogVenues } from "@/lib/catalog";
import { NEWS_EVENT } from "@/lib/news-store";
import type { NewsPost, Tournament, Venue } from "@/types";

export function HomeBoard() {
  const { settings } = useSiteSettings();
  const { locale, t } = useLocale();
  const now = useNow();
  const storedEntries = useEntries();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const syncNews = () => setReady(true);
    syncNews();
    window.addEventListener(NEWS_EVENT, syncNews);
    window.addEventListener("storage", syncNews);
    return () => {
      window.removeEventListener(NEWS_EVENT, syncNews);
      window.removeEventListener("storage", syncNews);
    };
  }, []);

  const tournaments = catalogTournaments(settings, locale, now)
    .map((item) => ({ ...item, status: registrationStatus(item, storedEntries ?? [], now, storedEntries != null) }))
    .filter((item) => item.status !== "종료");
  const visibleNews = ready ? catalogNews(settings, locale) : catalogSampleNews(settings, locale);
  const venues = catalogVenues(settings, locale);
  const gate = settings.communityGate;

  return (
    <>
      <NoticeSlide slides={settings.slides} />
      <FadeUp>
        <MainPlayer settings={settings} />
      </FadeUp>
      <FadeUp>
        <section className="border-t border-[#eaeaea] py-10 sm:py-16">
          <SectionTitle title={t.nav.tournaments} href="/tournaments" />
          <SlideRail>
            {tournaments.map((item) => (
              <li key={item.id} className="w-[82%] shrink-0 snap-start sm:w-[52%] lg:w-[38%]">
                <TournamentSlide item={item} status={t.status[item.status]} />
              </li>
            ))}
          </SlideRail>
        </section>
      </FadeUp>
      <FadeUp>
        <section className="border-t border-[#eaeaea] py-10 sm:py-16">
          <SectionTitle title={t.nav.news} href="/news" />
          <SlideRail>
            {visibleNews.map((item) => (
              <li key={item.id} className="w-[82%] shrink-0 snap-start sm:w-[52%] lg:w-[38%]">
                <NewsSlide item={item} category={t.categories[item.category]} />
              </li>
            ))}
          </SlideRail>
        </section>
      </FadeUp>
      <FadeUp>
        <section className="border-t border-[#eaeaea] py-10 sm:py-16">
          <SectionTitle title={t.nav.venues} href="/venues" />
          <SlideRail>
            {venues.map((item) => (
              <li key={item.id} className="w-[82%] shrink-0 snap-start sm:w-[52%] lg:w-[40%]">
                <VenueSlide item={item} />
              </li>
            ))}
          </SlideRail>
        </section>
      </FadeUp>
      <FadeUp>
        <CommunityGate label={gate.label} title={gate.title} href={gate.href} images={gate.images} />
      </FadeUp>
    </>
  );
}

function TournamentSlide({ item, status }: { item: Tournament; status: string }) {
  return (
    <Link href={`/tournaments/${item.id}`} className="group block">
      <PhotoFrame src={item.coverImage} alt={item.title} />
      <p className="mt-4 text-[11px] tracking-[0.18em]">{status}</p>
      <p className="mt-2 text-lg font-medium group-hover:underline">{item.title}</p>
    </Link>
  );
}

function NewsSlide({ item, category }: { item: NewsPost; category: string }) {
  return (
    <Link href={`/news/${item.id}`} className="group block">
      <PhotoFrame src={item.image} alt={item.title} ratio="aspect-[4/3]" />
      <p className="mt-4 text-[11px] tracking-[0.18em] text-[#8a8a8a]">
        {category} · {item.date}
      </p>
      <p className="mt-2 text-xl font-medium leading-snug group-hover:underline">{item.title}</p>
      <p className="mt-2 text-sm leading-6 text-[#6d6d6d]">{item.summary}</p>
    </Link>
  );
}

function VenueSlide({ item }: { item: Venue }) {
  if (!item.image) {
    return (
      <Link href="/venues" className="group flex aspect-[4/3] flex-col justify-end bg-[#f7f7f7] p-6">
        <p className="text-[11px] tracking-[0.18em] text-[#8a8a8a]">{item.region}</p>
        <p className="mt-4 text-2xl font-medium tracking-tight group-hover:underline">{item.name}</p>
        <p className="mt-3 text-sm leading-6 text-[#6d6d6d]">{item.address}</p>
      </Link>
    );
  }

  return (
    <Link href="/venues" className="group block">
      <PhotoFrame src={item.image} alt={item.name} ratio="aspect-[4/3]" />
      <p className="mt-4 text-lg font-medium group-hover:underline">{item.name}</p>
      <p className="mt-1 text-sm text-[#6d6d6d]">{item.address}</p>
    </Link>
  );
}

function CommunityGate({
  label,
  title,
  href,
  images,
}: {
  label: string;
  title: string;
  href: string;
  images: string[];
}) {
  const { t } = useLocale();
  const tiles = [0, 1, 2, 3].map((index) => images[index] ?? "");
  const className =
    "group grid items-center gap-8 border-t border-[#eaeaea] py-10 sm:gap-10 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:py-16";
  const body = (
    <>
      <div>
        <p className="text-[11px] tracking-[0.22em] text-[#8a8a8a]">{label}</p>
        <h2 className="mt-6 max-w-md text-4xl font-medium leading-tight tracking-tight sm:text-5xl">{title}</h2>
        <p className="mt-8 text-[11px] tracking-[0.18em] group-hover:underline">{t.home.toBoard}</p>
      </div>
      <div className="grid grid-cols-2 gap-2 sm:gap-3">
        {tiles.map((src, index) => (
          <div key={`${src}-${index}`} className="gate-tile relative aspect-[4/3]">
            {src ? <AssetView src={src} alt="" className="absolute inset-0 h-full w-full object-contain" /> : null}
          </div>
        ))}
      </div>
    </>
  );

  if (/^https?:\/\//i.test(href)) {
    return (
      <a href={href} className={className}>
        {body}
      </a>
    );
  }

  return (
    <Link href={href || "/board"} className={className}>
      {body}
    </Link>
  );
}

function SectionTitle({ title, href }: { title: string; href: string }) {
  return (
    <div className="mb-5 flex items-end justify-between sm:mb-8">
      <h2 className="text-2xl font-medium tracking-tight">{title}</h2>
      <Link href={href} className="text-hit text-[11px] tracking-[0.2em]">
        ALL
      </Link>
    </div>
  );
}
