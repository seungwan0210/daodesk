import { boardPosts, type BoardPost } from "@/data/board";
import type { Locale } from "@/data/i18n";
import { newsPosts } from "@/data/news";
import { tournaments } from "@/data/tournaments";
import { venues } from "@/data/venues";
import { localizeBoard, localizeNews, localizeTournament, localizeVenue } from "@/lib/localize";
import { loadNewsFeed } from "@/lib/news-store";
import {
  applyNewsOverrides,
  applyTournamentOverrides,
  applyVenueOverrides,
  type SiteSettings,
} from "@/lib/site-settings";
import { applyLiveStatus } from "@/lib/tournament-status";
import type { NewsPost, Tournament, Venue } from "@/types";

export function catalogTournaments(settings: SiteSettings, locale: Locale, now: number | null = null): Tournament[] {
  const samples = applyTournamentOverrides(
    tournaments.filter((item) => !settings.hiddenTournamentIds.includes(item.id)),
    settings,
  );
  return applyLiveStatus([...settings.createdTournaments, ...samples].map((item) => localizeTournament(item, locale)), now);
}

/** 신청 저장에 쓰는 한국어 원본. 화면 번역이 덮어쓰지 않습니다. */
export function canonicalTournament(settings: SiteSettings, id: string) {
  const created = settings.createdTournaments.find((item) => item.id === id);
  if (created) return created;
  const sample = tournaments.find((item) => item.id === id);
  if (!sample) return undefined;
  return applyTournamentOverrides([sample], settings)[0];
}

export function findTournament(settings: SiteSettings, locale: Locale, id: string, now: number | null = null) {
  return catalogTournaments(settings, locale, now).find((item) => item.id === id);
}

export function catalogVenues(settings: SiteSettings, locale: Locale): Venue[] {
  const samples = applyVenueOverrides(
    venues
      .filter((item) => !settings.hiddenVenueIds.includes(item.id))
      .map((item) => localizeVenue(item, locale)),
    settings,
  );
  return [...settings.createdVenues, ...samples];
}

export function catalogNews(settings: SiteSettings, locale: Locale) {
  const feed = loadNewsFeed().filter((item) => !settings.hiddenNewsIds.includes(item.id));
  return applyNewsOverrides(
    feed.map((item) => localizeNews(item, locale)),
    settings,
  );
}

export function catalogSampleNews(settings: SiteSettings, locale: Locale): NewsPost[] {
  return applyNewsOverrides(
    newsPosts
      .filter((item) => !settings.hiddenNewsIds.includes(item.id))
      .map((item) => localizeNews(item, locale)),
    settings,
  );
}

export function catalogBoard(locale: Locale): BoardPost[] {
  return boardPosts.map((item) => localizeBoard(item, locale));
}
