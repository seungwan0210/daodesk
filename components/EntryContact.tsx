"use client";

import { useLocale } from "@/components/useLocale";

export function EntryContact() {
  const { t } = useLocale();
  return (
    <div className="mt-10 border-t border-[#eaeaea] pt-6 text-sm leading-7">
      <p className="text-[11px] tracking-[0.16em] text-[#8a8a8a]">{t.contact.title}</p>
      <p className="mt-3">
        {t.contact.phone}{" "}
        <a href="tel:01025939470" className="underline">
          010-2593-9470
        </a>
      </p>
      <p>
        {t.contact.email}{" "}
        <a href="mailto:comong0210@naver.com" className="underline">
          comong0210@naver.com
        </a>
      </p>
    </div>
  );
}
