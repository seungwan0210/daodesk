"use client";

import { useEffect, useState } from "react";
import { ImageField } from "@/components/ImageField";
import { inputClass, primaryButtonClass } from "@/components/formStyles";
import { clearVideoFile, saveVideoFile } from "@/lib/media-store";
import {
  createDefaultSettings,
  loadSiteSettings,
  overviewVideoIds,
  saveSiteSettings,
  type OverviewBlocks,
  type OverviewMedia,
} from "@/lib/site-settings";

const blocks = [
  ["tournaments", "대회 정보", "/tournaments"],
  ["news", "소식", "/news"],
  ["venues", "매장 안내", "/venues"],
  ["community", "커뮤니티", "/board"],
] as const;

type BlockId = (typeof blocks)[number][0];

export function OverviewStudio() {
  const [draft, setDraft] = useState<OverviewBlocks>(createDefaultSettings().overview);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    setDraft(loadSiteSettings().overview);
  }, []);

  function patch(id: BlockId, next: Partial<OverviewMedia>) {
    setDraft((current) => ({ ...current, [id]: { ...current[id], ...next } }));
  }

  async function onVideo(id: BlockId, file: File | undefined) {
    setError("");
    if (!file) return;
    if (!file.type.startsWith("video/")) {
      setError("영상 파일만 올릴 수 있습니다.");
      return;
    }
    try {
      await saveVideoFile(file, overviewVideoIds[id]);
      patch(id, { useUpload: true, uploadName: file.name });
      setMessage("영상을 올렸습니다. 저장을 눌러야 오버뷰에 반영됩니다.");
    } catch {
      setError("영상을 저장하지 못했습니다.");
    }
  }

  async function removeVideo(id: BlockId) {
    await clearVideoFile(overviewVideoIds[id]);
    patch(id, { useUpload: false, uploadName: "" });
  }

  function onSave() {
    saveSiteSettings({ overview: draft });
    setDraft(loadSiteSettings().overview);
    setError("");
    setMessage("저장했습니다. 이 브라우저에만 남습니다.");
  }

  return (
    <div className="space-y-8">
      <section className="border border-[#eaeaea] p-6">
        <h2 className="text-lg font-medium">오버뷰 큰 칸</h2>
        <p className="mt-2 text-xs leading-5 text-[#8a8a8a]">
          대회 정보, 소식, 매장 안내, 커뮤니티 칸입니다. 흰 바탕 안의 무드톤 칸에 이름, 짧은 설명, 사진 또는 반복 영상, 더 알아보기가 들어갑니다. 사진은 칸에 맞춰 가운데 기준으로 채웁니다. 권장 1920×1080, 가로 16:9. 영상을 넣으면 소리가 꺼진 채로 반복되고, 사진보다 영상이 우선합니다. 비우면 각 목록의 대표 사진을 씁니다. 설명을 비우면 기본 문구가 보입니다. 저장은 이 브라우저에만 남습니다.
        </p>
        {message ? <p className="mt-3 text-sm">{message}</p> : null}
        {error ? <p className="mt-3 text-sm">{error}</p> : null}
        <button type="button" className={`${primaryButtonClass} mt-4`} onClick={onSave}>
          저장
        </button>
      </section>
      {blocks.map(([id, label, href]) => (
        <section key={id} className="border border-[#eaeaea] p-6">
          <h2 className="text-lg font-medium">{label}</h2>
          <p className="mt-2 text-xs leading-5 text-[#8a8a8a]">더 알아보기 버튼은 {href} 로 이동합니다.</p>
          <label className="mt-4 block text-sm">
            짧은 설명
            <input
              value={draft[id].description}
              onChange={(event) => patch(id, { description: event.target.value })}
              placeholder="비우면 기본 문구가 보입니다."
              className={inputClass}
            />
          </label>
          <div className="mt-4">
            <ImageField
              label="큰 사진"
              value={draft[id].image}
              onChange={(image) => patch(id, { image })}
              hint="권장 1920×1080, 16:9. 무드톤 칸 안의 사진 자리에 맞춰 가운데 기준으로 채웁니다."
            />
          </div>
          <label className="mt-4 block text-sm">
            반복 영상
            <input type="file" accept="video/*" onChange={(event) => void onVideo(id, event.target.files?.[0])} className="mt-2 block text-xs" />
            <span className="mt-2 block text-xs leading-5 text-[#8a8a8a]">가로 16:9를 권합니다. 이 브라우저에만 저장되고, 오버뷰에서는 소리 없이 반복됩니다.</span>
          </label>
          {draft[id].useUpload ? (
            <p className="mt-2 text-sm">
              {draft[id].uploadName || "올린 영상"}
              <button type="button" className="ml-3 underline" onClick={() => void removeVideo(id)}>
                영상 지우기
              </button>
            </p>
          ) : null}
        </section>
      ))}
    </div>
  );
}
