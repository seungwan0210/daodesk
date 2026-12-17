"use client";

import { useMemo, useState } from "react";
import { FadeUp } from "@/components/FadeUp";
import { VenueCard } from "@/components/VenueCard";
import { inputClass } from "@/components/formStyles";
import { useLocale } from "@/components/useLocale";
import { useSiteSettings } from "@/components/useSiteSettings";
import { catalogVenues } from "@/lib/catalog";

export function VenueBoard() {
  const [query, setQuery] = useState("");
  const { settings } = useSiteSettings();
  const { locale, t } = useLocale();
  const list = catalogVenues(settings, locale);

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return list;
    return list.filter((venue) => `${venue.name} ${venue.address}`.toLowerCase().includes(needle));
  }, [query, list]);

  return (
    <FadeUp className="py-8 sm:py-14">
      <h1 className="text-4xl font-medium tracking-tight">{t.nav.venues}</h1>
      <div className="mt-10 flex flex-col gap-4 border-b border-[#eaeaea] pb-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm tracking-[0.14em]">
          {t.labels.allRegions}
          <span className="ml-3 text-[#8a8a8a]">{t.labels.venueCount.replace("{n}", String(list.length))}</span>
        </p>
        <label className="w-full sm:w-72">
          <span className="sr-only">{t.labels.searchVenue}</span>
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={t.labels.searchVenue}
            className={inputClass}
          />
        </label>
      </div>
      {visible.length === 0 ? <p className="mt-12 text-sm text-[#8a8a8a]">{t.labels.noVenue}</p> : null}
      {visible.length > 0 ? (
        <ul className="mt-8">
          {visible.map((venue) => (
            <li key={venue.id}>
              <VenueCard venue={venue} />
            </li>
          ))}
        </ul>
      ) : null}
    </FadeUp>
  );
}
