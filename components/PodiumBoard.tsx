"use client";

import { useEffect, useState } from "react";
import { photoFileName, SaveablePhoto } from "@/components/SaveablePhoto";
import { useLocale } from "@/components/useLocale";
import { PODIUM_EVENT, loadPodium, type PodiumPlace, type PodiumSlot } from "@/lib/podium";
import type { Tournament } from "@/types";

const places: PodiumPlace[] = [1, 2, 3];

export function PodiumBoard({ tournament }: { tournament: Tournament }) {
  const { t } = useLocale();
  const [slots, setSlots] = useState<PodiumSlot[]>([]);

  useEffect(() => {
    const sync = () => setSlots(loadPodium(tournament.id));
    sync();
    window.addEventListener(PODIUM_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(PODIUM_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, [tournament.id]);

  const divisions = (tournament.divisions ?? []).filter((item) => item.label.trim());
  const groups = divisions
    .map((division) => ({
      division,
      places: places
        .map((place) => slots.find((item) => item.divisionId === division.id && item.place === place))
        .filter((item): item is PodiumSlot => Boolean(item && (item.src.trim() || item.name.trim()))),
    }))
    .filter((group) => group.places.length > 0);

  if (groups.length === 0) return null;

  const placeLabel = (place: PodiumPlace) => (place === 1 ? t.sketch.place1 : place === 2 ? t.sketch.place2 : t.sketch.place3);

  return (
    <section className="mt-10">
      <h2 className="text-2xl font-medium">{t.sketch.winners}</h2>
      <div className="mt-6 space-y-4">
        {groups.map((group) => (
          <div key={group.division.id} className="rounded-[22px] bg-[#f5f5f7] p-5">
            <h3 className="text-lg font-medium">{group.division.label}</h3>
            <ul className="mt-4 grid gap-4 lg:grid-cols-3">
              {group.places.map((slot) => (
                <li key={slot.id}>
                  <p className="text-sm text-[#6e6e73]">{placeLabel(slot.place)}</p>
                  {slot.name.trim() ? <p className="mt-1 text-base font-medium">{slot.name.trim()}</p> : null}
                  {slot.src ? (
                    <div className="mt-3">
                      <SaveablePhoto
                        src={slot.src}
                        alt={`${group.division.label} ${placeLabel(slot.place)}`}
                        filename={photoFileName(`${tournament.title}-${group.division.label}-${placeLabel(slot.place)}`, slot.place - 1)}
                        label={t.sketch.save}
                      />
                    </div>
                  ) : null}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}
