"use client";

import { useLocale } from "@/components/useLocale";

export function SiteFooter() {
  const { t } = useLocale();

  return (
    <footer className="relative z-10 mt-auto border-t border-[#eaeaea] bg-white">
      <p className="mx-auto w-full max-w-7xl px-4 py-8 text-[11px] tracking-[0.08em] text-[#8a8a8a] sm:px-8 sm:tracking-[0.22em]">
        {t.footer}
      </p>
    </footer>
  );
}
