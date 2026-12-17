import { copy, type Locale } from "@/data/i18n";
import type { BoardPost } from "@/data/board";
import { tournaments } from "@/data/tournaments";
import type { ContentLocale, NewsPost, Tournament, TournamentTranslation, Venue } from "@/types";

export function localizeTournament(item: Tournament, locale: Locale): Tournament {
  if (locale === "ko") return item;
  const original = tournaments.find((row) => row.id === item.id);
  const sample = copy[locale].samples.tournaments[item.id];
  const admin = locale === "en" || locale === "ja" ? item.i18n?.[locale] : undefined;
  const sampleText = (key: "title" | "formatLabel" | "dateLabel" | "place" | "fee" | "capacity" | "summary" | "notice") =>
    original && item[key] === original[key] ? sample?.[key] : undefined;
  return {
    ...item,
    title: first(admin?.title, sampleText("title"), item.title),
    formatLabel: first(sampleText("formatLabel"), item.formatLabel),
    dateLabel: first(admin?.dateLabel, sampleText("dateLabel"), item.dateLabel),
    place: first(admin?.place, sampleText("place"), item.place),
    fee: first(admin?.fee, sampleText("fee"), item.fee),
    capacity: first(sampleText("capacity"), item.capacity),
    summary: first(admin?.summary, sampleText("summary"), item.summary),
    notice: first(admin?.notice, sampleText("notice"), item.notice),
    divisions: (item.divisions ?? []).map((division) => ({
      ...division,
      label: first(admin?.divisions?.[division.id], division.label),
    })),
    payment: item.payment
      ? {
          ...item.payment,
          bankNote: first(admin?.bankNote, item.payment.bankNote),
          paypalNote: first(admin?.paypalNote, item.payment.paypalNote),
        }
      : item.payment,
    extraFields: item.extraFields.map((field) => {
      const translated = admin?.fields?.[field.id];
      const originalField = original?.extraFields.find((row) => row.id === field.id);
      const sampleField = originalField && originalField.label === field.label ? sample?.fields[field.id] : undefined;
      return {
        ...field,
        label: first(translated?.label, sampleField?.label, field.label),
        placeholder: first(translated?.placeholder, sampleField?.placeholder, field.placeholder) || undefined,
      };
    }),
  };
}

/** 선택지는 한국어 값을 저장하고, 화면 문구만 번역합니다. */
export function optionLabel(tournament: Tournament, fieldId: string, option: string, index: number, locale: Locale, choices: Record<string, string>) {
  if (locale === "en" || locale === "ja") {
    const custom = tournament.i18n?.[locale]?.fields?.[fieldId]?.options?.[index]?.trim();
    if (custom) return custom;
  }
  return choices[option] ?? option;
}

export function readTournamentI18n(value: unknown): Tournament["i18n"] | undefined {
  if (!isRecord(value)) return undefined;
  const next: Partial<Record<ContentLocale, TournamentTranslation>> = {};
  for (const lang of ["en", "ja"] as const) {
    const block = readTranslation(value[lang]);
    if (block) next[lang] = block;
  }
  return Object.keys(next).length > 0 ? next : undefined;
}

export function localizeVenue(item: Venue, locale: Locale): Venue {
  const sample = copy[locale].samples.venues[item.id];
  if (!sample) return item;
  return { ...item, ...sample };
}

export function localizeNews<T extends Pick<NewsPost, "id" | "title" | "summary" | "body">>(
  item: T,
  locale: Locale,
): T {
  const sample = copy[locale].samples.news[item.id];
  if (!sample) return item;
  return { ...item, title: sample.title, summary: sample.summary, body: sample.body };
}

export function localizeBoard(item: BoardPost, locale: Locale): BoardPost {
  const sample = copy[locale].samples.board[item.id];
  if (!sample) return item;
  return { ...item, title: sample.title, excerpt: sample.excerpt, body: sample.body };
}

function readTranslation(value: unknown): TournamentTranslation | undefined {
  if (!isRecord(value)) return undefined;
  const block: TournamentTranslation = {};
  for (const key of ["title", "summary", "notice", "place", "dateLabel", "fee", "bankNote", "paypalNote"] as const) {
    const text = typeof value[key] === "string" ? value[key].trim() : "";
    if (text) block[key] = text;
  }
  if (isRecord(value.divisions)) {
    const divisions: Record<string, string> = {};
    for (const [id, label] of Object.entries(value.divisions)) {
      if (typeof label === "string" && label.trim()) divisions[id] = label.trim();
    }
    if (Object.keys(divisions).length > 0) block.divisions = divisions;
  }
  if (isRecord(value.fields)) {
    const fields: NonNullable<TournamentTranslation["fields"]> = {};
    for (const [id, raw] of Object.entries(value.fields)) {
      if (!isRecord(raw)) continue;
      const label = typeof raw.label === "string" ? raw.label.trim() : "";
      const placeholder = typeof raw.placeholder === "string" ? raw.placeholder.trim() : "";
      const options = Array.isArray(raw.options)
        ? raw.options.filter((item): item is string => typeof item === "string").map((item) => item.trim())
        : [];
      if (!label && !placeholder && !options.some(Boolean)) continue;
      fields[id] = {
        ...(label ? { label } : {}),
        ...(placeholder ? { placeholder } : {}),
        ...(options.some(Boolean) ? { options } : {}),
      };
    }
    if (Object.keys(fields).length > 0) block.fields = fields;
  }
  return Object.keys(block).length > 0 ? block : undefined;
}

function first(...values: (string | undefined | null)[]) {
  for (const value of values) {
    const next = value?.trim();
    if (next) return next;
  }
  return "";
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}
