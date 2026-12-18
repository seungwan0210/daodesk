"use client";

import { useState } from "react";
import { AssetView } from "@/components/AssetView";
import { inputClass, primaryButtonClass } from "@/components/formStyles";
import { useSiteSettings } from "@/components/useSiteSettings";
import { catalogVenues } from "@/lib/catalog";
import { createId } from "@/lib/runtime";
import { readImageFile } from "@/lib/image-data";
import { venueMapLinks, venuePhotos } from "@/lib/maps";
import { deleteAsset, forgetAssets, putAsset } from "@/lib/media-store";
import { loadSiteSettings, saveSiteSettings } from "@/lib/site-settings";
import type { Venue, VenueFact } from "@/types";
import { VenueInfo, VenuePhotos } from "@/components/VenueCard";

export function VenueStudio() {
  const { settings } = useSiteSettings();
  const list = catalogVenues(settings, "ko");
  const [editing, setEditing] = useState<Venue | null>(null);
  const [message, setMessage] = useState("");
  const [pendingDelete, setPendingDelete] = useState<string | null>(null);

  function open(venue: Venue) {
    const images = venuePhotos(venue);
    setEditing({ ...venue, images, image: images[0] ?? "" });
  }

  function save(venue: Venue) {
    const images = (venue.images ?? []).map((item) => item.trim()).filter(Boolean);
    const next = { ...venue, images, image: images[0] ?? "" };
    const current = loadSiteSettings();
    const created = current.createdVenues.some((item) => item.id === venue.id) || !list.some((item) => item.id === venue.id);
    if (created) {
      const exists = current.createdVenues.some((item) => item.id === venue.id);
      saveSiteSettings({
        createdVenues: exists
          ? current.createdVenues.map((item) => (item.id === venue.id ? next : item))
          : [next, ...current.createdVenues],
      });
    } else {
      saveSiteSettings({
        venues: {
          ...current.venues,
          [venue.id]: {
            name: next.name,
            region: next.region,
            address: next.address,
            machineCount: next.machineCount,
            guide: next.guide,
            hours: next.hours ?? "",
            phone: next.phone ?? "",
            facts: next.facts ?? [],
            image: next.image ?? "",
            images,
          },
        },
      });
    }
    setEditing(next);
    setMessage("저장했습니다.");
  }

  async function remove(id: string) {
    const current = loadSiteSettings();
    const target = current.createdVenues.find((item) => item.id === id) ?? list.find((item) => item.id === id);
    try {
      await forgetAssets(target ? venuePhotos(target) : []);
    } catch {
      setMessage("사진을 지우지 못했습니다. 매장은 그대로 두었습니다.");
      return;
    }
    if (current.createdVenues.some((item) => item.id === id)) {
      saveSiteSettings({ createdVenues: current.createdVenues.filter((item) => item.id !== id) });
    } else {
      saveSiteSettings({ hiddenVenueIds: [...current.hiddenVenueIds, id] });
    }
    setEditing(null);
    setPendingDelete(null);
  }

  return (
    <div>
      {editing ? (
        <button type="button" className="border border-[#111111] px-3 py-2 text-xs tracking-[0.12em]" onClick={() => setEditing(null)}>
          ← 목록으로
        </button>
      ) : (
        <>
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="text-lg font-medium">매장 안내</h2>
              <p className="mt-2 text-sm leading-6 text-[#8a8a8a]">매장을 고르면 입력과 카드 화면을 함께 봅니다. 저장해야 매장 안내에 올라갑니다.</p>
            </div>
            <button
              type="button"
              className={primaryButtonClass}
              onClick={() => {
                setPendingDelete(null);
                open({
                  id: createId(),
                  name: "",
                  region: "",
                  address: "",
                  machineCount: 1,
                  guide: "",
                  hours: "",
                  phone: "",
                  facts: [],
                  image: "",
                  images: [],
                });
              }}
            >
              새 매장
            </button>
          </div>
          <ul className="mt-6 border-t border-[#eaeaea]">
            {list.map((venue, index) => (
              <li key={venue.id} className="flex flex-wrap items-center gap-3 border-b border-[#eaeaea] py-4 text-sm">
                <span className="w-8 tabular-nums text-[#8a8a8a]">{String(index + 1).padStart(2, "0")}</span>
                <button type="button" className="min-w-0 flex-1 truncate text-left font-medium hover:underline" onClick={() => open(venue)}>
                  {venue.name}
                </button>
                <span className="max-w-40 truncate text-xs text-[#8a8a8a]">{venue.region}</span>
                <button type="button" className="border border-[#111111] px-2.5 py-1.5 text-[11px] tracking-[0.08em]" onClick={() => open(venue)}>
                  수정
                </button>
                {pendingDelete === venue.id ? (
                  <button
                    type="button"
                    className="bg-[#111111] px-2.5 py-1.5 text-[11px] tracking-[0.08em] text-white"
                    onClick={() => remove(venue.id)}
                  >
                    정말 삭제
                  </button>
                ) : (
                  <button type="button" className="border border-[#111111] px-2.5 py-1.5 text-[11px] tracking-[0.08em]" onClick={() => setPendingDelete(venue.id)}>
                    삭제
                  </button>
                )}
              </li>
            ))}
          </ul>
        </>
      )}
      {editing ? (
        <div className="mt-6 lg:grid lg:grid-cols-[minmax(0,0.92fr)_minmax(0,1.08fr)] lg:items-start lg:gap-8">
        <section key={editing.id}>
          <label className="block text-sm">
            매장명
            <input value={editing.name} onChange={(event) => setEditing({ ...editing, name: event.target.value })} className={inputClass} />
          </label>
          <label className="mt-4 block text-sm">
            지역
            <input value={editing.region} onChange={(event) => setEditing({ ...editing, region: event.target.value })} className={inputClass} />
          </label>
          <label className="mt-4 block text-sm">
            주소
            <input
              value={editing.address}
              onChange={(event) => setEditing({ ...editing, address: event.target.value })}
              placeholder="지도와 길찾기에 쓰입니다"
              className={inputClass}
            />
          </label>
          <p className="mt-2 text-xs leading-5 text-[#8a8a8a]">주소를 비우면 지도 열기와 길찾기 버튼이 나오지 않습니다.</p>
          <label className="mt-4 block text-sm">
            기기 수
            <input
              type="number"
              min={1}
              value={editing.machineCount}
              onChange={(event) => setEditing({ ...editing, machineCount: Number(event.target.value) || 1 })}
              className={inputClass}
            />
          </label>
          <label className="mt-4 block text-sm">
            매장 안내
            <textarea
              value={editing.guide}
              onChange={(event) => setEditing({ ...editing, guide: event.target.value })}
              rows={3}
              placeholder="매장 특징, 찾아오는 길"
              className={inputClass}
            />
          </label>
          <label className="mt-4 block text-sm">
            영업시간
            <textarea
              value={editing.hours ?? ""}
              onChange={(event) => setEditing({ ...editing, hours: event.target.value })}
              rows={3}
              placeholder="평일 14:00 - 02:00 / 주말 12:00 - 02:00 / 매주 월요일 휴무"
              className={inputClass}
            />
          </label>
          <label className="mt-4 block text-sm">
            연락처
            <input
              value={editing.phone ?? ""}
              onChange={(event) => setEditing({ ...editing, phone: event.target.value })}
              placeholder="02-1234-5678 또는 010-0000-0000"
              inputMode="tel"
              className={inputClass}
            />
          </label>
          <p className="mt-2 text-xs leading-5 text-[#8a8a8a]">연락처를 넣으면 휴대폰에서 눌러 바로 전화할 수 있습니다. 비워 두면 화면에 나오지 않습니다.</p>
          <VenueFactsEditor facts={editing.facts ?? []} onChange={(facts) => setEditing({ ...editing, facts })} />
          <VenuePhotoEditor
            images={editing.images ?? []}
            onChange={(images) => setEditing({ ...editing, images, image: images[0] ?? "" })}
          />
          <div className="mt-8 flex gap-4">
            <button type="button" className={primaryButtonClass} disabled={!editing.name.trim()} onClick={() => save(editing)}>
              저장
            </button>
            <button type="button" className="text-xs underline" onClick={() => remove(editing.id)}>
              삭제
            </button>
          </div>
        </section>
        <VenuePreview venue={editing} />
        </div>
      ) : null}
      {message ? <p className="mt-6 text-sm">{message}</p> : null}
    </div>
  );
}

function VenueFactsEditor({ facts, onChange }: { facts: VenueFact[]; onChange: (facts: VenueFact[]) => void }) {
  function update(id: string, next: Partial<VenueFact>) {
    onChange(facts.map((item) => (item.id === id ? { ...item, ...next } : item)));
  }

  function move(index: number, delta: number) {
    const next = [...facts];
    const target = index + delta;
    if (target < 0 || target >= next.length) return;
    const [item] = next.splice(index, 1);
    next.splice(target, 0, item);
    onChange(next);
  }

  return (
    <div className="mt-8 border-t border-[#eaeaea] pt-6">
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-sm">추가 정보</h3>
        <button
          type="button"
          className="text-xs underline"
          onClick={() => onChange([...facts, { id: createId(), label: "", value: "" }])}
        >
          항목 추가
        </button>
      </div>
      <p className="mt-2 text-xs leading-5 text-[#8a8a8a]">보유 기기, 주차 안내, 대관 문의, SNS처럼 지점마다 다른 내용을 원하는 만큼 넣을 수 있습니다. 라벨이나 내용이 비면 그 줄은 보이지 않습니다.</p>
      {facts.map((fact, index) => (
        <div key={fact.id} className="mt-4 border-t border-[#eaeaea] pt-4">
          <p className="text-xs tabular-nums text-[#8a8a8a]">{String(index + 1).padStart(2, "0")}</p>
          <label className="mt-2 block text-sm">
            라벨
            <input
              value={fact.label}
              onChange={(event) => update(fact.id, { label: event.target.value })}
              placeholder="예: 주차 안내"
              className={inputClass}
            />
          </label>
          <label className="mt-3 block text-sm">
            내용
            <textarea
              value={fact.value}
              onChange={(event) => update(fact.id, { value: event.target.value })}
              rows={2}
              placeholder="예: 건물 뒤편 무료 주차"
              className={inputClass}
            />
          </label>
          <div className="mt-3 flex gap-3 text-xs">
            <button type="button" className="underline" onClick={() => move(index, -1)}>
              위로
            </button>
            <button type="button" className="underline" onClick={() => move(index, 1)}>
              아래로
            </button>
            <button type="button" className="underline" onClick={() => onChange(facts.filter((item) => item.id !== fact.id))}>
              삭제
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}

function VenuePhotoEditor({ images, onChange }: { images: string[]; onChange: (images: string[]) => void }) {
  const [url, setUrl] = useState("");
  const [progress, setProgress] = useState("");
  const [error, setError] = useState("");

  function move(index: number, delta: number) {
    const next = [...images];
    const target = index + delta;
    if (target < 0 || target >= next.length) return;
    const [item] = next.splice(index, 1);
    next.splice(target, 0, item);
    onChange(next);
  }

  async function onFiles(list: FileList | null) {
    const files = [...(list ?? [])].filter((file) => file.type.startsWith("image/"));
    if (files.length === 0) return;
    setError("");
    const next = [...images];
    for (let index = 0; index < files.length; index += 1) {
      setProgress(`${index + 1} / ${files.length} 올리는 중`);
      try {
        next.push(await putAsset(await readImageFile(files[index])));
      } catch {
        setError("일부 사진을 읽지 못했습니다.");
      }
    }
    onChange(next);
    setProgress(next.length > images.length ? `${next.length - images.length}장을 목록에 넣었습니다. 저장하면 반영됩니다.` : "");
  }

  function addUrl() {
    const href = url.trim();
    if (!href) return;
    onChange([...images, href]);
    setUrl("");
  }

  return (
    <div className="mt-8 border-t border-[#eaeaea] pt-6">
      <h3 className="text-sm font-medium">업장 사진</h3>
      <p className="mt-2 text-xs leading-5 text-[#8a8a8a]">
        맨 위 사진이 대표입니다. 권장 가로 1200px, 세로는 자유. 매장 카드에서는 대표 사진이 먼저 보이고, 사진이 여러 장이면 옆으로 넘겨 봅니다. 사진은 가운데 기준으로 잘라 고정 칸에 맞춥니다. 사진을 지우거나 매장을 삭제하면 저장된 파일도 함께 지웁니다.
      </p>
      <input
        type="file"
        accept="image/*"
        multiple
        className="mt-3 block text-xs"
        onChange={(event) => {
          void onFiles(event.target.files);
          event.target.value = "";
        }}
      />
      <div className="mt-3 flex items-end gap-3">
        <label className="block flex-1 text-sm">
          이미지 주소
          <input value={url} onChange={(event) => setUrl(event.target.value)} placeholder="https://" className={inputClass} />
        </label>
        <button type="button" className="mb-1 text-xs underline" onClick={addUrl} disabled={!url.trim()}>
          주소 추가
        </button>
      </div>
      {progress ? <p className="mt-2 text-xs">{progress}</p> : null}
      {error ? <p className="mt-2 text-xs">{error}</p> : null}
      <ul className="mt-4 space-y-4">
        {images.map((src, index) => (
          <li key={`${src}-${index}`}>
            <AssetView src={src} alt="" className="max-h-48 w-full bg-[#f7f7f7] object-contain" />
            <p className="mt-2 text-[11px] tracking-[0.14em] text-[#8a8a8a]">{index === 0 ? "대표 사진" : `${index + 1}번째`}</p>
            <div className="mt-2 flex gap-3 text-xs">
              <button type="button" className="underline" onClick={() => move(index, -1)}>
                위로
              </button>
              <button type="button" className="underline" onClick={() => move(index, 1)}>
                아래로
              </button>
              <button
                type="button"
                className="underline"
                onClick={() => {
                  void deleteAsset(src)
                    .then(() => onChange(images.filter((_, item) => item !== index)))
                    .catch(() => setError("사진을 지우지 못했습니다. 다시 시도해 주세요."));
                }}
              >
                삭제
              </button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

function VenuePreview({ venue }: { venue: Venue }) {
  const photos = venuePhotos(venue);
  const links = venueMapLinks(venue);
  return (
    <aside className="border border-[#eaeaea] bg-[#f7f7f7] lg:sticky lg:top-[12.25rem] lg:max-h-[calc(100vh-13.5rem)] lg:overflow-y-auto">
      <div className="border-b border-[#eaeaea] bg-white px-4 py-3">
        <p className="text-sm font-medium">매장 미리보기</p>
        <p className="mt-1 text-[11px] leading-5 text-[#8a8a8a]">매장 안내 카드에 보이는 모습입니다. 저장 전에도 바로 반영됩니다.</p>
      </div>
      <article className="bg-white p-4">
        <p className="text-[11px] tracking-[0.14em] text-[#8a8a8a]">{venue.region || "지역"}</p>
        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-2">
          <h2 className="text-2xl font-medium">{venue.name || "매장명"}</h2>
          {links ? (
            <div className="flex gap-2 text-[11px]">
              <span className="btn-secondary">지도</span>
              <span className="btn-secondary">길찾기</span>
            </div>
          ) : (
            <p className="text-[11px] text-[#8a8a8a]">주소를 넣으면 지도와 길찾기가 생깁니다.</p>
          )}
        </div>
        <p className="mt-2 text-sm leading-6">{venue.address || "주소"}</p>
        <VenuePhotos photos={photos} name={venue.name || "매장명"} />
        <p className="mt-2 text-sm text-[#6d6d6d]">기기 {venue.machineCount || 0}</p>
        <p className="mt-3 whitespace-pre-wrap text-sm leading-6">{venue.guide || "매장 안내"}</p>
        <p className="mt-4 text-[11px] tracking-[0.16em] underline">더보기</p>
        <VenueInfo venue={venue} />
      </article>
    </aside>
  );
}
