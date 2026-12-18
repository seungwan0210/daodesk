"use client";

import { useMemo, useState } from "react";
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
    <div className="py-8 sm:py-14">
      <h1 className="text-center text-3xl font-medium tracking-tight">{t.nav.venues}</h1>
      <p className="mt-3 text-center text-sm text-[#6e6e73]">{t.labels.venueCount.replace("{n}", String(list.length))}</p>
      <label className="mx-auto mt-6 block max-w-md">
        <span className="sr-only">{t.labels.searchVenue}</span>
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={t.labels.searchVenue}
          className={inputClass}
        />
      </label>
      {visible.length === 0 ? <p className="mt-8 text-center text-sm text-[#8a8a8a]">{t.labels.noVenue}</p> : null}
      {visible.length > 0 ? (
        <ul className="mt-8 grid items-start gap-4 lg:grid-cols-3">
          {visible.map((venue) => (
            <li key={venue.id}>
              <VenueCard venue={venue} />
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
