import { noteLocalWrite } from "@/lib/cloud-publish";
import { limitOf } from "@/lib/capacity";
import { createId } from "@/lib/runtime";
import { readTournamentI18n } from "@/lib/localize";
import { readDivisions, readTournamentPayment } from "@/lib/payment";
import type { ExtraField, NewsCategory, NewsFact, NewsPost, Tournament, TournamentStatus, Venue, VenueFact } from "@/types";

export const SITE_SETTINGS_EVENT = "darts-portal-site-settings";

const STORAGE_KEY = "darts-portal-site-settings";

export type LinkIcon = "soop" | "youtube" | "instagram" | "link";

export type ExternalLink = {
  id: string;
  label: string;
  href: string;
  icon: LinkIcon;
  /** 직접 올린 아이콘. 있으면 기본 아이콘 대신 이 그림을 씁니다. */
  iconImage?: string;
  visible: boolean;
};

export type PlayerMode = "popular" | "ad" | "live";

export type VideoSlot = {
  id: string;
  title: string;
  /** true면 관리자가 이름을 직접 고친 상태라 자동 제목으로 덮지 않습니다. */
  titleLocked?: boolean;
  /** 비어 있으면 유튜브 썸네일을 사용합니다. */
  thumbnail: string;
  mode: PlayerMode;
  videoUrl: string;
  soopUrl: string;
  useUpload: boolean;
  uploadName: string;
};

export type Slide = {
  id: string;
  text: string;
  href: string;
};

export type CommunityGate = {
  label: string;
  title: string;
  href: string;
  images: string[];
};

/** 오버뷰의 대회·소식·업장 큰 칸. 영상이 있으면 그 파일을 반복하고, 없으면 사진을 씁니다. */
export type OverviewMedia = {
  image: string;
  useUpload: boolean;
  uploadName: string;
  description: string;
};

export type OverviewBlocks = {
  tournaments: OverviewMedia;
  news: OverviewMedia;
  venues: OverviewMedia;
  community: OverviewMedia;
};

export type SiteSettings = {
  siteName: string;
  tagline: string;
  /** 헤더 로고. 비어 있으면 기본 마크를 씁니다. */
  mark: string;
  links: ExternalLink[];
  player: {
    mode: PlayerMode;
    videoUrl: string;
    soopUrl: string;
    /** 올린 영상 파일이 있으면 평상시 모드에서 그 파일을 먼저 재생합니다. */
    useUpload: boolean;
    uploadName: string;
    title: string;
    titleLocked?: boolean;
    /** 비어 있으면 유튜브 썸네일을 사용합니다. */
    thumbnail: string;
  };
  /** 홈 메인 영상 아래 네 칸. 누르면 메인과 자리가 바뀝니다. */
  subs: VideoSlot[];
  noticeBar: {
    visible: boolean;
    text: string;
  };
  home: {
    eyebrow: string;
    title: string;
    description: string;
  };
  slides: Slide[];
  communityGate: CommunityGate;
  /** 오버뷰 하단 세 칸의 큰 사진 또는 반복 영상. */
  overview: OverviewBlocks;
  /** Google Apps Script 웹 앱 주소. 비어 있으면 시트로는 보내지 않습니다. */
  sheetWebhookUrl: string;
  createdTournaments: Tournament[];
  createdVenues: Venue[];
  hiddenTournamentIds: string[];
  hiddenVenueIds: string[];
  hiddenNewsIds: string[];
  tournaments: Record<string, TournamentPatch>;
  venues: Record<string, VenuePatch>;
  news: Record<string, NewsPatch>;
};

export type TournamentPatch = Partial<
  Pick<
    Tournament,
    | "title"
    | "summary"
    | "dateLabel"
    | "place"
    | "fee"
    | "capacity"
    | "capacityLimit"
    | "closedEarly"
    | "status"
    | "entryOpensAt"
    | "deadlineAt"
    | "eventAt"
    | "formatLabel"
    | "tag"
    | "notice"
    | "coverImage"
    | "backgroundImage"
    | "detailImage"
    | "gallery"
    | "publicFields"
    | "extraFields"
    | "divisions"
    | "payment"
    | "i18n"
  >
>;

export type VenuePatch = Partial<
  Pick<Venue, "name" | "region" | "address" | "machineCount" | "guide" | "image" | "images" | "hours" | "phone" | "facts">
>;

export type NewsPatch = Partial<
  Pick<NewsPost, "title" | "summary" | "category" | "date" | "tags" | "body" | "image" | "backgroundImage" | "detailImages" | "facts" | "link">
>;

const STATUSES: TournamentStatus[] = ["예정", "모집중", "마감임박", "마감", "종료"];
const ICONS: LinkIcon[] = ["soop", "youtube", "instagram", "link"];

export function createDefaultSettings(): SiteSettings {
  return {
    siteName: "DAO DESK",
    tagline: "DARTSLIVE TOURNAMENT",
    mark: "",
    links: [
      {
        id: "soop",
        label: "SOOP",
        href: "https://www.sooplive.co.kr",
        icon: "soop",
        visible: true,
      },
      {
        id: "youtube",
        label: "YouTube",
        href: "https://www.youtube.com",
        icon: "youtube",
        visible: true,
      },
      {
        id: "instagram",
        label: "Instagram",
        href: "https://www.instagram.com",
        icon: "instagram",
        visible: true,
      },
    ],
    player: {
      mode: "popular",
      videoUrl: "",
      soopUrl: "",
      useUpload: false,
      uploadName: "",
      title: "",
      thumbnail: "",
    },
    subs: defaultSubs(),
    noticeBar: {
      visible: true,
      text: "3월 대회 엔트리를 받고 있습니다. 참가비는 입금 확인 후 확정됩니다.",
    },
    home: {
      eyebrow: "토너먼트",
      title: "다트 포털",
      description: "",
    },
    slides: [
      { id: "march-entry", text: "3월 대회 엔트리", href: "/tournaments" },
      { id: "seomyeon", text: "서면 매장 기기 점검", href: "/news/seomyeon-check" },
    ],
    createdTournaments: [],
    createdVenues: [],
    hiddenTournamentIds: [],
    hiddenVenueIds: [],
    hiddenNewsIds: [],
    tournaments: {},
    venues: {},
    news: {},
    communityGate: {
      label: "COMMUNITY",
      title: "다트·대회 이야기",
      href: "/board",
      images: [],
    },
    overview: emptyOverview(),
    sheetWebhookUrl: "",
  };
}

export function loadSiteSettings(): SiteSettings {
  const defaults = createDefaultSettings();
  if (typeof window === "undefined") return defaults;

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaults;
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return defaults;
    const record = parsed as Partial<SiteSettings>;
    return {
      ...defaults,
      siteName: textOr(record.siteName === "다트 포털" ? "" : record.siteName, defaults.siteName),
      tagline: textOr(record.tagline, defaults.tagline),
      mark: typeof record.mark === "string" ? record.mark.trim() : "",
      links: sanitizeLinks(record.links, defaults.links),
      player: {
        mode: readPlayerMode(record.player),
        videoUrl: textOr(record.player?.videoUrl, ""),
        soopUrl: textOr(record.player?.soopUrl, ""),
        useUpload: record.player?.useUpload === true,
        uploadName: textOr(record.player?.uploadName, ""),
        title: textOr(record.player?.title, ""),
        titleLocked: record.player?.titleLocked === true ? true : record.player?.titleLocked === false ? false : undefined,
        thumbnail: textOr(record.player?.thumbnail, ""),
      },
      subs: sanitizeSubs(record.subs),
      noticeBar: {
        visible: record.noticeBar?.visible !== false,
        text: textOr(record.noticeBar?.text, defaults.noticeBar.text),
      },
      home: {
        eyebrow: textOr(record.home?.eyebrow, defaults.home.eyebrow),
        title: textOr(record.home?.title, defaults.home.title),
        description: textOr(record.home?.description, defaults.home.description),
      },
      tournaments: sanitizeTournamentPatches(record.tournaments),
      venues: sanitizeVenuePatches(record.venues),
      news: sanitizeNewsPatches(record.news),
      slides: Array.isArray(record.slides) ? sanitizeSlides(record.slides) : legacySlides(defaults, record.noticeBar),
      createdTournaments: sanitizeTournaments(record.createdTournaments),
      createdVenues: sanitizeVenues(record.createdVenues),
      hiddenTournamentIds: stringList(record.hiddenTournamentIds),
      hiddenVenueIds: stringList(record.hiddenVenueIds),
      hiddenNewsIds: stringList(record.hiddenNewsIds),
      communityGate: sanitizeCommunityGate(record.communityGate, defaults.communityGate),
      overview: sanitizeOverview(record.overview, defaults.overview),
      sheetWebhookUrl: sanitizeWebhook(record.sheetWebhookUrl),
    };
  } catch {
    return defaults;
  }
}

export function saveSiteSettings(patch: Partial<SiteSettings>) {
  const current = loadSiteSettings();
  const merged: SiteSettings = {
    ...current,
    ...patch,
    mark: patch.mark !== undefined ? patch.mark.trim() : current.mark,
    links: patch.links ? sanitizeLinks(patch.links, current.links) : current.links,
    player: patch.player ? { ...current.player, ...patch.player } : current.player,
    subs: patch.subs ? sanitizeSubs(patch.subs) : current.subs,
    noticeBar: patch.noticeBar ? { ...current.noticeBar, ...patch.noticeBar } : current.noticeBar,
    home: patch.home ? { ...current.home, ...patch.home } : current.home,
    tournaments: patch.tournaments ?? current.tournaments,
    venues: patch.venues ?? current.venues,
    news: patch.news ?? current.news,
    slides: patch.slides ? sanitizeSlides(patch.slides) : current.slides,
    createdTournaments: patch.createdTournaments
      ? sanitizeTournaments(patch.createdTournaments)
      : current.createdTournaments,
    createdVenues: patch.createdVenues ? sanitizeVenues(patch.createdVenues) : current.createdVenues,
    hiddenTournamentIds: patch.hiddenTournamentIds
      ? stringList(patch.hiddenTournamentIds)
      : current.hiddenTournamentIds,
    hiddenVenueIds: patch.hiddenVenueIds ? stringList(patch.hiddenVenueIds) : current.hiddenVenueIds,
    hiddenNewsIds: patch.hiddenNewsIds ? stringList(patch.hiddenNewsIds) : current.hiddenNewsIds,
    communityGate: patch.communityGate
      ? sanitizeCommunityGate(patch.communityGate, current.communityGate)
      : current.communityGate,
    overview: patch.overview ? sanitizeOverview(patch.overview, current.overview) : current.overview,
    sheetWebhookUrl:
      patch.sheetWebhookUrl !== undefined ? sanitizeWebhook(patch.sheetWebhookUrl) : current.sheetWebhookUrl,
  };
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
  noteLocalWrite(STORAGE_KEY);
  window.dispatchEvent(new Event(SITE_SETTINGS_EVENT));
  return merged;
}

export function applyTournamentOverrides(list: Tournament[], settings: SiteSettings) {
  return list.map((item) => ({ ...item, ...settings.tournaments[item.id] }));
}

export function applyVenueOverrides(list: Venue[], settings: SiteSettings) {
  return list.map((item) => ({ ...item, ...settings.venues[item.id] }));
}

export function applyNewsOverrides<T extends NewsPost>(list: T[], settings: SiteSettings): T[] {
  return list.map((item) => ({ ...item, ...settings.news[item.id] }));
}

export function defaultSubs(): VideoSlot[] {
  return [1, 2, 3, 4].map((index) => emptySlot(`sub-${index}`, `서브 ${index}`));
}

function emptySlot(id: string, title: string): VideoSlot {
  return { id, title, thumbnail: "", mode: "popular", videoUrl: "", soopUrl: "", useUpload: false, uploadName: "" };
}

function sanitizeSubs(value: unknown): VideoSlot[] {
  const defaults = defaultSubs();
  const list = Array.isArray(value) ? value : [];
  return defaults.map((fallback, index) => sanitizeSlot(list[index], fallback));
}

function sanitizeSlot(value: unknown, fallback: VideoSlot): VideoSlot {
  if (!value || typeof value !== "object") return fallback;
  const slot = value as Partial<VideoSlot>;
  return {
    id: typeof slot.id === "string" && slot.id.trim() ? slot.id.trim() : fallback.id,
    title: textOr(slot.title, fallback.title),
    titleLocked: slot.titleLocked === true ? true : slot.titleLocked === false ? false : undefined,
    thumbnail: textOr(slot.thumbnail, ""),
    mode: readPlayerMode(slot),
    videoUrl: textOr(slot.videoUrl, ""),
    soopUrl: textOr(slot.soopUrl, ""),
    useUpload: slot.useUpload === true,
    uploadName: textOr(slot.uploadName, ""),
  };
}

function readPlayerMode(player: Partial<SiteSettings["player"]> | undefined): PlayerMode {
  const mode = player?.mode as string | undefined;
  if (mode === "live" || mode === "soop") return "live";
  if (mode === "ad") return "ad";
  if (mode === "popular") return "popular";
  if (mode === "video" && player?.useUpload) return "ad";
  return "popular";
}

function emptyOverviewMedia(): OverviewMedia {
  return { image: "", useUpload: false, uploadName: "", description: "" };
}

export function emptyOverview(): OverviewBlocks {
  return {
    tournaments: emptyOverviewMedia(),
    news: emptyOverviewMedia(),
    venues: emptyOverviewMedia(),
    community: emptyOverviewMedia(),
  };
}

export const overviewVideoIds = {
  tournaments: "overview-tournaments",
  news: "overview-news",
  venues: "overview-venues",
  community: "overview-community",
} as const;

function sanitizeOverview(value: unknown, fallback: OverviewBlocks): OverviewBlocks {
  if (!value || typeof value !== "object") return fallback;
  const record = value as Partial<OverviewBlocks>;
  return {
    tournaments: sanitizeOverviewMedia(record.tournaments, fallback.tournaments),
    news: sanitizeOverviewMedia(record.news, fallback.news),
    venues: sanitizeOverviewMedia(record.venues, fallback.venues),
    community: sanitizeOverviewMedia(record.community, fallback.community),
  };
}

function sanitizeOverviewMedia(value: unknown, fallback: OverviewMedia): OverviewMedia {
  if (!value || typeof value !== "object") return fallback;
  const media = value as Partial<OverviewMedia>;
  return {
    image: typeof media.image === "string" ? media.image.trim() : fallback.image,
    useUpload: media.useUpload === true,
    uploadName: typeof media.uploadName === "string" ? media.uploadName.trim() : "",
    description: typeof media.description === "string" ? media.description.trim() : fallback.description,
  };
}

function sanitizeCommunityGate(value: unknown, fallback: CommunityGate): CommunityGate {
  if (!value || typeof value !== "object") return fallback;
  const gate = value as Partial<CommunityGate>;
  const images = Array.isArray(gate.images)
    ? gate.images.filter((item): item is string => typeof item === "string" && item.trim().length > 0).slice(0, 4)
    : fallback.images;
  return {
    label: textOr(gate.label, fallback.label),
    title: textOr(gate.title, fallback.title),
    href: safeHref(gate.href, fallback.href),
    images,
  };
}

function sanitizeWebhook(value: unknown) {
  if (typeof value !== "string") return "";
  const url = value.trim();
  return /^https:\/\//i.test(url) ? url : "";
}

function safeHref(value: unknown, fallback: string) {
  if (typeof value !== "string") return fallback;
  const href = value.trim();
  if (/^\/(?!\/)/.test(href) || /^https?:\/\//i.test(href)) return href;
  return fallback;
}

function textOr(value: unknown, fallback: string) {
  return typeof value === "string" && value.trim() ? value.trim() : fallback;
}

function sanitizeLinks(value: unknown, fallback: ExternalLink[]) {
  if (!Array.isArray(value)) return fallback;
  const links = value.flatMap((item) => {
    if (!isLink(item)) return [];
    return [{ ...item, iconImage: typeof item.iconImage === "string" ? item.iconImage.trim() : "" }];
  });
  return links.length > 0 || value.length === 0 ? links : fallback;
}

function isLink(value: unknown): value is ExternalLink {
  if (!value || typeof value !== "object") return false;
  const link = value as Partial<ExternalLink>;
  return (
    typeof link.id === "string" &&
    typeof link.label === "string" &&
    typeof link.href === "string" &&
    ICONS.includes(link.icon as LinkIcon) &&
    typeof link.visible === "boolean"
  );
}

function sanitizeTournamentPatches(value: unknown): Record<string, TournamentPatch> {
  if (!isRecord(value)) return {};
  const next: Record<string, TournamentPatch> = {};
  for (const [id, patch] of Object.entries(value)) {
    if (!patch || typeof patch !== "object") continue;
    const source = patch as TournamentPatch;
    const clean: TournamentPatch = {};
    assignText(clean, source, ["title", "summary", "dateLabel", "place", "fee", "capacity", "formatLabel", "notice"]);
    if (source.status && STATUSES.includes(source.status)) clean.status = source.status;
    if (typeof source.entryOpensAt === "string") clean.entryOpensAt = source.entryOpensAt.trim();
    if (typeof source.deadlineAt === "string") clean.deadlineAt = source.deadlineAt.trim();
    if (typeof source.eventAt === "string") clean.eventAt = source.eventAt.trim();
    if (source.tag === "싱글" || source.tag === "복식" || source.tag === "여성부") clean.tag = source.tag;
    if (typeof source.coverImage === "string") clean.coverImage = source.coverImage.trim();
    if (typeof source.backgroundImage === "string") clean.backgroundImage = source.backgroundImage.trim();
    if (typeof source.detailImage === "string") clean.detailImage = source.detailImage.trim();
    if (Array.isArray(source.gallery)) clean.gallery = source.gallery.filter((item) => typeof item === "string");
    if (Array.isArray(source.publicFields)) clean.publicFields = stringList(source.publicFields);
    if (Array.isArray(source.extraFields)) clean.extraFields = source.extraFields.filter(isExtraField);
    if (Array.isArray(source.divisions)) clean.divisions = readDivisions(source.divisions);
    if (source.payment && typeof source.payment === "object") clean.payment = readTournamentPayment(source.payment);
    const i18n = readTournamentI18n(source.i18n);
    if (i18n) clean.i18n = i18n;
    if (source.capacityLimit === null) clean.capacityLimit = null;
    else {
      const limit = limitOf(source.capacityLimit);
      if (limit != null) clean.capacityLimit = limit;
    }
    if (typeof source.closedEarly === "boolean") clean.closedEarly = source.closedEarly;
    if (Object.keys(clean).length > 0) next[id] = clean;
  }
  return next;
}

function sanitizeVenuePatches(value: unknown): Record<string, VenuePatch> {
  if (!isRecord(value)) return {};
  const next: Record<string, VenuePatch> = {};
  for (const [id, patch] of Object.entries(value)) {
    if (!patch || typeof patch !== "object") continue;
    const source = patch as VenuePatch;
    const clean: VenuePatch = {};
    assignText(clean, source, ["name", "region", "guide"]);
    if (typeof source.address === "string") clean.address = source.address.trim();
    if (typeof source.hours === "string") clean.hours = source.hours.trim();
    if (typeof source.phone === "string") clean.phone = source.phone.trim();
    if (typeof source.machineCount === "number" && source.machineCount > 0) {
      clean.machineCount = source.machineCount;
    }
    if (typeof source.image === "string") clean.image = source.image.trim();
    if (Array.isArray(source.images)) clean.images = stringList(source.images);
    if (Array.isArray(source.facts)) clean.facts = readVenueFacts(source.facts);
    if (Object.keys(clean).length > 0) next[id] = clean;
  }
  return next;
}

function sanitizeNewsPatches(value: unknown): Record<string, NewsPatch> {
  if (!isRecord(value)) return {};
  const next: Record<string, NewsPatch> = {};
  for (const [id, patch] of Object.entries(value)) {
    if (!patch || typeof patch !== "object") continue;
    const source = patch as NewsPatch;
    const clean: NewsPatch = {};
    assignText(clean, source, ["title", "summary"]);
    if (source.category === "공지" || source.category === "소식") clean.category = source.category;
    if (typeof source.date === "string") clean.date = source.date.trim();
    if (Array.isArray(source.tags)) clean.tags = cleanTags(source.tags);
    if (typeof source.image === "string") clean.image = source.image.trim();
    if (typeof source.backgroundImage === "string") clean.backgroundImage = source.backgroundImage.trim();
    if (Array.isArray(source.detailImages)) clean.detailImages = stringList(source.detailImages);
    if (Array.isArray(source.facts)) clean.facts = sanitizeFacts(source.facts);
    if (source.link && typeof source.link === "object") {
      clean.link = {
        label: typeof source.link.label === "string" ? source.link.label.trim() : "",
        href: typeof source.link.href === "string" ? source.link.href.trim() : "",
      };
    }
    if (Array.isArray(source.body)) {
      const body = source.body.filter((line) => typeof line === "string" && line.trim());
      if (body.length > 0) clean.body = body;
    }
    if (Object.keys(clean).length > 0) next[id] = clean;
  }
  return next;
}

function cleanTags(value: unknown) {
  if (!Array.isArray(value)) return [];
  return value
    .filter((item): item is string => typeof item === "string")
    .map((item) => item.trim().replace(/^#+/, ""))
    .filter(Boolean);
}

function readVenueFacts(value: unknown): VenueFact[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item, index) => {
    if (!item || typeof item !== "object") return [];
    const fact = item as Partial<VenueFact>;
    const label = typeof fact.label === "string" ? fact.label.trim() : "";
    const text = typeof fact.value === "string" ? fact.value.trim() : "";
    if (!label && !text) return [];
    return [{ id: typeof fact.id === "string" && fact.id ? fact.id : `venue-fact-${index}`, label, value: text }];
  });
}

function sanitizeFacts(value: unknown): NewsFact[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item) => {
    if (!item || typeof item !== "object") return [];
    const fact = item as Partial<NewsFact>;
    if (typeof fact.label !== "string" && typeof fact.value !== "string") return [];
    const label = typeof fact.label === "string" ? fact.label.trim() : "";
    const text = typeof fact.value === "string" ? fact.value.trim() : "";
    if (!label && !text) return [];
    return [{ id: typeof fact.id === "string" && fact.id ? fact.id : createId(), label, value: text }];
  });
}

function assignText<T extends object>(target: T, source: T, keys: (keyof T)[]) {
  for (const key of keys) {
    const value = source[key];
    if (typeof value === "string" && value.trim()) {
      target[key] = value.trim() as T[keyof T];
    }
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function stringList(value: unknown) {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is string => typeof item === "string" && item.trim().length > 0);
}

function legacySlides(defaults: SiteSettings, notice: Partial<SiteSettings["noticeBar"]> | undefined): Slide[] {
  const text = typeof notice?.text === "string" ? notice.text.trim() : "";
  if (notice?.visible === false || !text || text === defaults.noticeBar.text) return defaults.slides;
  return [{ id: "legacy-notice", text, href: "" }, ...defaults.slides.filter((slide) => slide.text !== text)];
}

function sanitizeSlides(value: unknown): Slide[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item) => {
    if (!item || typeof item !== "object") return [];
    const slide = item as Partial<Slide>;
    if (typeof slide.id !== "string" || typeof slide.text !== "string" || !slide.text.trim()) return [];
    return [{ id: slide.id, text: slide.text.trim(), href: typeof slide.href === "string" ? slide.href : "" }];
  });
}

function sanitizeTournaments(value: unknown): Tournament[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item) => {
    const tournament = sanitizeTournament(item);
    return tournament ? [tournament] : [];
  });
}

function sanitizeTournament(value: unknown): Tournament | null {
  if (!value || typeof value !== "object") return null;
  const source = value as Partial<Tournament>;
  if (typeof source.id !== "string" || typeof source.title !== "string" || !source.title.trim()) return null;
  const tag = source.tag === "복식" || source.tag === "여성부" ? source.tag : "싱글";
  const status = source.status && STATUSES.includes(source.status) ? source.status : "모집중";
  const i18n = readTournamentI18n(source.i18n);
  return {
    id: source.id,
    title: source.title.trim(),
    tag,
    formatLabel: textOr(source.formatLabel, ""),
    dateLabel: textOr(source.dateLabel, ""),
    place: textOr(source.place, ""),
    fee: textOr(source.fee, ""),
    capacity: textOr(source.capacity, ""),
    ...(source.capacityLimit === null || limitOf(source.capacityLimit) != null
      ? { capacityLimit: source.capacityLimit === null ? null : limitOf(source.capacityLimit) }
      : {}),
    closedEarly: source.closedEarly === true,
    status,
    entryOpensAt: typeof source.entryOpensAt === "string" ? source.entryOpensAt.trim() : "",
    deadlineAt: typeof source.deadlineAt === "string" ? source.deadlineAt.trim() : "",
    eventAt: typeof source.eventAt === "string" ? source.eventAt.trim() : "",
    summary: textOr(source.summary, ""),
    notice: textOr(source.notice, ""),
    accent: source.accent === "blue" || source.accent === "amber" ? source.accent : "red",
    coverImage: typeof source.coverImage === "string" ? source.coverImage.trim() : "",
    backgroundImage: typeof source.backgroundImage === "string" ? source.backgroundImage.trim() : "",
    detailImage: typeof source.detailImage === "string" ? source.detailImage.trim() : "",
    gallery: Array.isArray(source.gallery) ? source.gallery.filter((item) => typeof item === "string") : [],
    publicFields: Array.isArray(source.publicFields) ? stringList(source.publicFields) : ["divisions", "name", "paid"],
    extraFields: Array.isArray(source.extraFields) ? source.extraFields.filter(isExtraField) : [],
    divisions: readDivisions(source.divisions),
    payment: readTournamentPayment(source.payment),
    ...(i18n ? { i18n } : {}),
  };
}

function sanitizeVenues(value: unknown): Venue[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item) => {
    if (!item || typeof item !== "object") return [];
    const source = item as Partial<Venue>;
    if (typeof source.id !== "string" || typeof source.name !== "string" || !source.name.trim()) return [];
    return [
      {
        id: source.id,
        name: source.name.trim(),
        region: textOr(source.region, ""),
        address: textOr(source.address, ""),
        machineCount: typeof source.machineCount === "number" && source.machineCount > 0 ? source.machineCount : 1,
        guide: textOr(source.guide, ""),
        image: typeof source.image === "string" ? source.image.trim() : "",
        images: Array.isArray(source.images) ? stringList(source.images) : [],
        hours: textOr(source.hours, ""),
        phone: textOr(source.phone, ""),
        facts: readVenueFacts(source.facts),
      },
    ];
  });
}

function isExtraField(value: unknown): value is ExtraField {
  if (!value || typeof value !== "object") return false;
  const field = value as Partial<ExtraField>;
  return typeof field.id === "string" && typeof field.label === "string";
}

export function isNewsCategory(value: string): value is NewsCategory {
  return value === "공지" || value === "소식";
}
