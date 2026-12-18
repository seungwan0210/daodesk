"use client";

import { useEffect, useState } from "react";
import { AssetView } from "@/components/AssetView";
import { inputClass } from "@/components/formStyles";
import { readImageFile } from "@/lib/image-data";
import { deleteAsset, putAsset } from "@/lib/media-store";
import { PODIUM_EVENT, loadPodium, writePodium, type PodiumPlace, type PodiumSlot } from "@/lib/podium";
import { createId } from "@/lib/runtime";

const places: PodiumPlace[] = [1, 2, 3];
const placeLabel: Record<PodiumPlace, string> = { 1: "1위", 2: "2위", 3: "3위" };

export function PodiumEditor({
  tournamentId,
  divisions,
}: {
  tournamentId: string;
  divisions: { id: string; label: string }[];
}) {
  const [slots, setSlots] = useState<PodiumSlot[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    const sync = () => setSlots(loadPodium(tournamentId));
    sync();
    window.addEventListener(PODIUM_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(PODIUM_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, [tournamentId]);

  function current(divisionId: string, place: PodiumPlace) {
    return slots.find((item) => item.divisionId === divisionId && item.place === place);
  }

  function save(divisionId: string, place: PodiumPlace, next: Partial<Pick<PodiumSlot, "name" | "src" | "storageKey">>) {
    const prev = current(divisionId, place);
    writePodium({
      id: prev?.id ?? createId(),
      tournamentId,
      divisionId,
      place,
      name: next.name ?? prev?.name ?? "",
      storageKey: next.storageKey ?? prev?.storageKey ?? "",
      src: next.src ?? prev?.src ?? "",
    });
  }

  async function onFile(divisionId: string, place: PodiumPlace, file: File | undefined) {
    if (!file || !file.type.startsWith("image/")) return;
    setError("");
    try {
      const prev = current(divisionId, place);
      const storageKey = await putAsset(await readImageFile(file));
      if (prev?.storageKey) await deleteAsset(prev.storageKey);
      save(divisionId, place, { storageKey, src: storageKey });
    } catch {
      setError("사진을 읽지 못했습니다.");
    }
  }

  async function clearPhoto(divisionId: string, place: PodiumPlace) {
    const prev = current(divisionId, place);
    if (!prev) return;
    if (prev.storageKey) await deleteAsset(prev.storageKey);
    save(divisionId, place, { storageKey: "", src: "" });
  }

  return (
    <div className="mt-10 border-t border-[#eaeaea] pt-6">
      <h3 className="text-sm font-medium">대회 결과</h3>
      <p className="mt-2 text-xs leading-5 text-[#8a8a8a]">
        참가 부문마다 1위, 2위, 3위를 넣을 수 있습니다. 비우면 방문자 화면에는 현장 스케치만 나옵니다.
      </p>
      {divisions.length === 0 ? (
        <p className="mt-3 text-xs leading-5 text-[#8a8a8a]">참가 부문이 없습니다. 대회 수정의 참가부문에서 만든 뒤에 넣을 수 있습니다.</p>
      ) : (
        divisions.map((division) => (
          <div key={division.id} className="mt-6">
            <h4 className="text-sm font-medium">{division.label || "부문명"}</h4>
            <div className="mt-3 grid gap-4 lg:grid-cols-3">
              {places.map((place) => {
                const slot = current(division.id, place);
                return (
                  <div key={place} className="rounded-[22px] bg-[#f5f5f7] p-4">
                    <p className="text-sm">{placeLabel[place]}</p>
                    <label className="mt-3 block text-xs">
                      이름
                      <input
                        value={slot?.name ?? ""}
                        onChange={(event) => save(division.id, place, { name: event.target.value })}
                        className={inputClass}
                      />
                    </label>
                    {slot?.src ? (
                      <div className="mt-3">
                        <AssetView src={slot.src} alt="" className="h-36 w-full bg-white object-contain" />
                        <button type="button" className="mt-2 text-xs underline" onClick={() => void clearPhoto(division.id, place)}>
                          이 사진 삭제
                        </button>
                      </div>
                    ) : null}
                    <input
                      type="file"
                      accept="image/*"
                      className="mt-3 block text-xs"
                      onChange={(event) => {
                        void onFile(division.id, place, event.target.files?.[0]);
                        event.target.value = "";
                      }}
                    />
                  </div>
                );
              })}
            </div>
          </div>
        ))
      )}
      {error ? <p className="mt-3 text-xs">{error}</p> : null}
    </div>
  );
}
