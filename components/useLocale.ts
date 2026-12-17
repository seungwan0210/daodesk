"use client";

import { useEffect, useState } from "react";
import { copy, type Copy, type Locale } from "@/data/i18n";
import { LOCALE_EVENT, loadLocale, saveLocale } from "@/lib/locale";

export function useLocale() {
  const [locale, setLocaleState] = useState<Locale>("ko");

  useEffect(() => {
    const sync = () => {
      const next = loadLocale();
      setLocaleState(next);
      document.documentElement.lang = next;
    };
    sync();
    window.addEventListener(LOCALE_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(LOCALE_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  const t: Copy = copy[locale];

  function setLocale(next: Locale) {
    saveLocale(next);
  }

  return { locale, setLocale, t };
}
