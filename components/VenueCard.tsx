"use client";

import { useState } from "react";
import { AssetView } from "@/components/AssetView";
import { SlideRail } from "@/components/SlideRail";
import { ghostButtonClass } from "@/components/formStyles";
import { useLocale } from "@/components/useLocale";
import { venueMapLinks, venuePhoneHref, venuePhotos, visibleVenueFacts } from "@/lib/maps";
import type { Venue } from "@/types";

export function VenueCard({ venue }: { venue: Venue }) {
  const { t } = useLocale();
  const [open, setOpen] = useState(false);
  const photos = venuePhotos(venue);
  const links = venueMapLinks(venue);
  const facts = visibleVenueFacts(venue);
  const hasDetail = Boolean(venue.hours?.trim()) || Boolean(venue.phone?.trim()) || facts.length > 0;

  return (
    <article className="border-t border-[#eaeaea] py-8">
      {venue.region ? <p className="text-[11px] tracking-[0.18em] text-[#8a8a8a]">{venue.region}</p> : null}
      <div className={`${venue.region ? "mt-2" : ""} flex flex-wrap items-center gap-x-4 gap-y-2`}>
        <h2 className="text-2xl font-medium tracking-tight">{venue.name}</h2>
        {links ? (
          <div className="flex gap-2 text-[11px] tracking-[0.16em]">
            <a href={links.map} target="_blank" rel="noreferrer" className={ghostButtonClass}>
              {t.labels.map}
            </a>
            <a href={links.directions} target="_blank" rel="noreferrer" className={ghostButtonClass}>
              {t.labels.directions}
            </a>
          </div>
        ) : null}
      </div>
      {venue.address ? <p className="mt-3 text-sm leading-6">{venue.address}</p> : null}
      <p className="mt-3 text-sm text-[#6d6d6d]">
        {t.labels.machines} {venue.machineCount}
      </p>
      {venue.guide ? <p className="mt-3 whitespace-pre-wrap text-sm leading-7 text-[#111111]">{venue.guide}</p> : null}
      {hasDetail ? (
        <button
          type="button"
          aria-expanded={open}
          onClick={() => setOpen((value) => !value)}
          className="text-hit mt-4 text-[11px] tracking-[0.16em]"
        >
          {open ? t.labels.less : t.labels.more}
        </button>
      ) : null}
      {open ? (
        <div className="mt-6">
          <VenueInfo venue={venue} />
        </div>
      ) : null}
      {photos.length > 0 ? (
        <div className="mt-8">
          <VenueSlides name={venue.name} photos={photos} />
        </div>
      ) : null}
    </article>
  );
}

export function VenueInfo({ venue }: { venue: Venue }) {
  const { t } = useLocale();
  const hours = venue.hours?.trim() ?? "";
  const phone = venue.phone?.trim() ?? "";
  const phoneHref = venuePhoneHref(phone);
  const facts = visibleVenueFacts(venue);
  const rows = [
    hours ? { id: "hours", label: t.labels.hours, value: hours } : null,
    phone ? { id: "phone", label: t.labels.phone, value: phone, href: phoneHref } : null,
    ...facts.map((fact) => ({ id: fact.id, label: fact.label.trim(), value: fact.value.trim() })),
  ].filter((row): row is { id: string; label: string; value: string; href?: string } => Boolean(row));
  if (rows.length === 0) return null;

  return (
    <dl className="mt-5 border-t border-[#eaeaea]">
      {rows.map((row) => (
        <div key={row.id} className="grid grid-cols-[6.5rem_minmax(0,1fr)] gap-4 border-b border-[#eaeaea] py-3 text-sm sm:grid-cols-[8rem_minmax(0,1fr)]">
          <dt className="text-[#8a8a8a]">{row.label}</dt>
          <dd className="min-w-0 whitespace-pre-wrap leading-6">
            {row.href ? (
              <a href={row.href} className="underline">
                {row.value}
              </a>
            ) : (
              row.value
            )}
          </dd>
        </div>
      ))}
    </dl>
  );
}

function VenueSlides({ name, photos }: { name: string; photos: string[] }) {
  const width =
    photos.length <= 1
      ? "w-full max-w-sm"
      : photos.length === 2
        ? "w-[calc(50%-0.75rem)]"
        : photos.length === 3
          ? "w-[calc((100%-3rem)/3)]"
          : "w-[78%] sm:w-[calc(50%-0.75rem)] lg:w-[calc((100%-4.5rem)/4)]";

  return (
    <SlideRail>
      {photos.map((src, index) => (
        <li key={`${src}-${index}`} className={`${width} shrink-0 snap-start`}>
          <div className="venue-frame bg-[#f7f7f7]">
            <AssetView src={src} alt={name} className="block h-auto w-full" />
          </div>
        </li>
      ))}
    </SlideRail>
  );
}
