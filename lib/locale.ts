import { isLocale, type Locale } from "@/data/i18n";

export const LOCALE_KEY = "darts-portal-locale";
export const LOCALE_EVENT = "darts-portal-locale";

export function loadLocale(): Locale {
  if (typeof window === "undefined") return "ko";
  const stored = window.localStorage.getItem(LOCALE_KEY);
  return stored && isLocale(stored) ? stored : "ko";
}

export function saveLocale(locale: Locale) {
  window.localStorage.setItem(LOCALE_KEY, locale);
  document.documentElement.lang = locale;
  window.dispatchEvent(new Event(LOCALE_EVENT));
}
