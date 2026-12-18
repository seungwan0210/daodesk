"use client";

import { useEffect, useRef, useState } from "react";
import { AssetView } from "@/components/AssetView";
import { Placeholder } from "@/components/Placeholder";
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
    <article className="flex flex-col rounded-[22px] bg-[#f5f5f7] px-5 pb-6 pt-6 text-center">
      <p className="line-clamp-1 min-h-[1rem] text-xs text-[#6e6e73]">{venue.region}</p>
      <h2 className="mt-2 line-clamp-2 min-h-[3.25rem] text-xl font-medium leading-snug">{venue.name}</h2>
      <p className="mt-2 line-clamp-2 min-h-[2.5rem] text-sm text-[#6e6e73]">{venue.address}</p>
      <VenuePhotos photos={photos} name={venue.name} />
      <p className="mt-4 line-clamp-2 min-h-[3rem] text-sm leading-6 text-[#6e6e73]">{venue.guide}</p>
      <p className="mt-2 line-clamp-1 text-sm text-[#6e6e73]">
        {t.labels.machines} {venue.machineCount}
      </p>
      <div className="mt-auto flex flex-wrap justify-center gap-2 pt-6">
        {links ? (
          <>
            <a href={links.map} target="_blank" rel="noreferrer" className={ghostButtonClass}>
              {t.labels.map}
            </a>
            <a href={links.directions} target="_blank" rel="noreferrer" className={ghostButtonClass}>
              {t.labels.directions}
            </a>
          </>
        ) : null}
        {hasDetail ? (
          <button type="button" aria-expanded={open} onClick={() => setOpen((value) => !value)} className={ghostButtonClass}>
            {open ? t.labels.less : t.labels.more}
          </button>
        ) : null}
      </div>
      {open ? (
        <div className="mt-4 text-left">
          <VenueInfo venue={venue} />
        </div>
      ) : null}
    </article>
  );
}

export function VenuePhotos({ photos, name }: { photos: string[]; name: string }) {
  const { t } = useLocale();
  const scroller = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const photoKey = photos.join("|");

  useEffect(() => {
    const node = scroller.current;
    if (node) node.scrollLeft = 0;
    setIndex(0);
  }, [photoKey]);

  function sync() {
    const node = scroller.current;
    if (!node || photos.length === 0) return;
    const width = Math.max(node.clientWidth, 1);
    setIndex(Math.min(photos.length - 1, Math.max(0, Math.round(node.scrollLeft / width))));
  }

  function go(next: number) {
    const node = scroller.current;
    if (!node) return;
    const clamped = Math.max(0, Math.min(photos.length - 1, next));
    node.scrollTo({ left: clamped * node.clientWidth, behavior: "smooth" });
    setIndex(clamped);
  }

  if (photos.length === 0) {
    return (
      <div className="relative mt-6 aspect-video overflow-hidden bg-[#ececf0]">
        <Placeholder label={name} className="absolute inset-0" />
      </div>
    );
  }

  return (
    <div className="relative mt-6">
      <div
        ref={scroller}
        onScroll={sync}
        className="flex snap-x snap-mandatory overflow-x-auto overflow-y-hidden overscroll-x-contain bg-[#ececf0] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {photos.map((src, photoIndex) => (
          <div key={`${src}-${photoIndex}`} className="relative aspect-video w-full shrink-0 snap-start overflow-hidden">
            <AssetView
              src={src}
              alt=""
              className="absolute inset-0 h-full w-full scale-110 object-cover object-center opacity-60 blur-xl"
            />
            <AssetView
              src={src}
              alt={photoIndex === 0 ? name : ""}
              className="absolute inset-0 h-full w-full object-contain object-center"
            />
          </div>
        ))}
      </div>
      {photos.length > 1 ? (
        <>
          <PhotoArrow label={t.labels.previous} direction="left" disabled={index === 0} onClick={() => go(index - 1)} />
          <PhotoArrow
            label={t.labels.next}
            direction="right"
            disabled={index === photos.length - 1}
            onClick={() => go(index + 1)}
          />
          <p className="pointer-events-none absolute bottom-2 right-2 rounded-full bg-white/90 px-2 py-0.5 text-[11px] text-[#111111]">
            {index + 1} / {photos.length}
          </p>
        </>
      ) : null}
    </div>
  );
}

function PhotoArrow({
  label,
  direction,
  disabled,
  onClick,
}: {
  label: string;
  direction: "left" | "right";
  disabled: boolean;
  onClick: () => void;
}) {
  const place = direction === "left" ? "left-2" : "right-2";
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className={`absolute top-1/2 z-10 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-[#111111] disabled:opacity-30 ${place}`}
    >
      <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden>
        <path
          d={direction === "left" ? "M14.5 5.5 8 12l6.5 6.5" : "M9.5 5.5 16 12l-6.5 6.5"}
          fill="none"
          stroke="currentColor"
          strokeWidth="1.2"
        />
      </svg>
    </button>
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
