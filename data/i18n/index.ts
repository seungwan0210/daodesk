import en from "@/data/i18n/en";
import ja from "@/data/i18n/ja";
import ko from "@/data/i18n/ko";
import type { Copy } from "@/data/i18n/types";

export type { Copy } from "@/data/i18n/types";

export const localeOrder = ["ko", "en", "ja"] as const;

export type Locale = (typeof localeOrder)[number];

export const localeLabels: Record<Locale, string> = {
  ko: "KO",
  en: "EN",
  ja: "JA",
};

export const copy: Record<Locale, Copy> = { ko, en, ja };

export function isLocale(value: string): value is Locale {
  return localeOrder.includes(value as Locale);
}
