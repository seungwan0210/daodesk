"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AssetView } from "@/components/AssetView";
import { FadeUp } from "@/components/FadeUp";
import { MainPlayer } from "@/components/MainPlayer";
import { NoticeSlide } from "@/components/NoticeSlide";
import { Placeholder } from "@/components/Placeholder";
import { primaryButtonClass } from "@/components/formStyles";
import { loadVideoFile, loadVideoUrl } from "@/lib/media-store";
import { venuePhotos } from "@/lib/maps";
import { overviewVideoIds, type OverviewMedia } from "@/lib/site-settings";
import { useLocale } from "@/components/useLocale";
import { useEntries } from "@/components/useEntries";
import { useNow } from "@/components/useNow";
import { useSiteSettings } from "@/components/useSiteSettings";
import { registrationStatus } from "@/lib/capacity";
import { catalogNews, catalogSampleNews, catalogTournaments, catalogVenues } from "@/lib/catalog";
import { NEWS_EVENT } from "@/lib/news-store";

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
  const overview = settings.overview;
  const communityFallback = settings.communityGate.images.find((src) => src.trim()) || "";

  return (
    <>
      <NoticeSlide slides={settings.slides} />
      <FadeUp>
        <MainPlayer settings={settings} />
      </FadeUp>
      <FadeUp>
        <OverviewBand
          title={t.nav.tournaments}
          description={overview.tournaments.description || t.home.overviewTournaments}
          href="/tournaments"
          action={t.home.learnMore}
          media={overview.tournaments}
          slotId={overviewVideoIds.tournaments}
          fallback={tournaments[0]?.coverImage || ""}
        />
      </FadeUp>
      <FadeUp>
        <OverviewBand
          title={t.nav.news}
          description={overview.news.description || t.home.overviewNews}
          href="/news"
          action={t.home.learnMore}
          media={overview.news}
          slotId={overviewVideoIds.news}
          fallback={visibleNews[0]?.image || ""}
        />
      </FadeUp>
      <FadeUp>
        <OverviewBand
          title={t.nav.venues}
          description={overview.venues.description || t.home.overviewVenues}
          href="/venues"
          action={t.home.learnMore}
          media={overview.venues}
          slotId={overviewVideoIds.venues}
          fallback={venues[0] ? venuePhotos(venues[0])[0] || "" : ""}
        />
      </FadeUp>
      <FadeUp>
        <OverviewBand
          title={t.nav.board}
          description={overview.community.description || t.home.overviewBoard}
          href="/board"
          action={t.home.learnMore}
          media={overview.community}
          slotId={overviewVideoIds.community}
          fallback={communityFallback}
        />
      </FadeUp>
    </>
  );
}

function OverviewBand({
  title,
  description,
  href,
  action,
  media,
  slotId,
  fallback,
}: {
  title: string;
  description: string;
  href: string;
  action: string;
  media: OverviewMedia;
  slotId: string;
  fallback: string;
}) {
  const panelRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const node = panelRef.current;
    if (!node) return;
    const fit = () => {
      const parent = node.parentElement;
      if (!parent) return;
      let left = 0;
      let current: HTMLElement | null = parent;
      while (current) {
        left += current.offsetLeft;
        current = current.offsetParent as HTMLElement | null;
      }
      const inset = 8;
      node.style.width = `${Math.max(0, document.documentElement.clientWidth - inset * 2)}px`;
      node.style.marginLeft = `${inset - left}px`;
      node.style.marginRight = "0px";
    };
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, []);

  useEffect(() => {
    const node = panelRef.current;
    if (!node) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      node.classList.add("is-shown");
      return;
    }
    const onScreen = node.getBoundingClientRect().top < window.innerHeight * 0.86;
    if (onScreen) {
      node.classList.add("is-shown");
      return;
    }
    node.classList.add("is-armed");
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        node.classList.add("is-shown");
        observer.disconnect();
      },
      { threshold: 0.22 },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return (
    <section ref={panelRef} className="overview-panel mt-2 bg-[#f5f5f7] px-4 pb-10 pt-12 text-center sm:px-8 sm:pb-14 sm:pt-16">
      <h2 className="overview-copy text-[2rem] font-medium leading-tight tracking-tight sm:text-5xl">{title}</h2>
      {description ? <p className="overview-copy overview-copy-late mx-auto mt-3 max-w-xl text-base leading-7 text-[#6e6e73] sm:text-lg">{description}</p> : null}
      <OverviewVisual media={media} slotId={slotId} fallback={fallback} alt={title} />
      <div className="overview-cta-wrap mt-8">
        <Link href={href} className={`${primaryButtonClass} overview-cta`}>
          {action}
        </Link>
      </div>
    </section>
  );
}

function OverviewVisual({
  media,
  slotId,
  fallback,
  alt,
}: {
  media: OverviewMedia;
  slotId: string;
  fallback: string;
  alt: string;
}) {
  const [fileUrl, setFileUrl] = useState<string | null>(null);
  const [fileTick, setFileTick] = useState(0);

  useEffect(() => {
    const sync = () => setFileTick((count) => count + 1);
    window.addEventListener("darts-portal-site-settings", sync);
    return () => window.removeEventListener("darts-portal-site-settings", sync);
  }, []);

  useEffect(() => {
    const remote = loadVideoUrl(slotId);
    if (remote) {
      setFileUrl(remote);
      return;
    }
    if (!media.useUpload) {
      setFileUrl(null);
      return;
    }
    let cancelled = false;
    let objectUrl = "";
    loadVideoFile(slotId)
      .then((blob) => {
        if (cancelled || !blob) return;
        objectUrl = URL.createObjectURL(blob);
        setFileUrl(objectUrl);
      })
      .catch(() => {
        if (!cancelled) setFileUrl(null);
      });
    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [media.useUpload, media.uploadName, slotId, fileTick]);

  const still = media.image.trim() || fallback;
  return (
    <div className="overview-media relative mx-auto mt-8 aspect-video w-full max-w-5xl overflow-hidden bg-[#ececf0]">
      {fileUrl ? (
        <video
          src={fileUrl}
          autoPlay
          loop
          muted
          playsInline
          ref={(node) => {
            if (!node) return;
            const hide = () => {
              for (let index = 0; index < node.textTracks.length; index += 1) {
                node.textTracks[index].mode = "disabled";
              }
            };
            hide();
            node.textTracks.onaddtrack = hide;
          }}
          onLoadedMetadata={(event) => {
            const node = event.currentTarget;
            for (let index = 0; index < node.textTracks.length; index += 1) {
              node.textTracks[index].mode = "disabled";
            }
          }}
          className="absolute inset-0 h-full w-full object-cover"
        />
      ) : still ? (
        <AssetView src={still} alt={alt} className="absolute inset-0 h-full w-full object-cover" />
      ) : (
        <Placeholder label={alt} className="absolute inset-0" />
      )}
    </div>
  );
}
