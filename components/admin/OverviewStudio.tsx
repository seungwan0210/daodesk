"use client";

import { useEffect, useRef, useState } from "react";
import { ImageField } from "@/components/ImageField";
import { inputClass, primaryButtonClass } from "@/components/formStyles";
import { clearVideoFile, loadVideoUrl, saveVideoFile } from "@/lib/media-store";
import {
  SITE_SETTINGS_EVENT,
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
  const draftRef = useRef(draft);
  draftRef.current = draft;

  const [videoFiles, setVideoFiles] = useState<Partial<Record<BlockId, boolean>>>({});

  useEffect(() => {
    setDraft(loadSiteSettings().overview);
    const sync = () =>
      setVideoFiles(Object.fromEntries(blocks.map(([id]) => [id, Boolean(loadVideoUrl(overviewVideoIds[id]))])));
    sync();
    window.addEventListener(SITE_SETTINGS_EVENT, sync);
    return () => window.removeEventListener(SITE_SETTINGS_EVENT, sync);
  }, []);

  function patch(id: BlockId, next: Partial<OverviewMedia>) {
    setDraft((current) => ({ ...current, [id]: { ...current[id], ...next } }));
  }

  async function onVideo(id: BlockId, file: File | undefined) {
    setError("");
    if (!file) return;
    if (!file.type.startsWith("video/") && !/\.(mp4|webm|ogg|mov|m4v)$/i.test(file.name)) {
      setError("영상 파일만 올릴 수 있습니다.");
      return;
    }
    setMessage("영상을 올리는 중입니다. 0%");
    try {
      await saveVideoFile(file, overviewVideoIds[id], (percent) => setMessage(`영상을 올리는 중입니다. ${percent}%`));
      const current = draftRef.current;
      const next = { ...current, [id]: { ...current[id], useUpload: true, uploadName: file.name } };
      saveSiteSettings({ overview: next });
      setDraft(next);
      setMessage("영상을 올렸습니다.");
    } catch {
      setError("영상을 저장하지 못했습니다.");
      setMessage("");
    }
  }

  async function removeVideo(id: BlockId) {
    setError("");
    try {
      await clearVideoFile(overviewVideoIds[id]);
    } catch {
      setError("영상 파일을 지우지 못했습니다. 다시 시도해 주세요.");
      return;
    }
    const current = draftRef.current;
    const next = { ...current, [id]: { ...current[id], useUpload: false, uploadName: "" } };
    saveSiteSettings({ overview: next });
    setDraft(next);
    setMessage("영상을 내렸습니다. 저장소 파일도 지웠습니다.");
  }

  function onSave() {
    saveSiteSettings({ overview: draft });
    setDraft(loadSiteSettings().overview);
    setError("");
    setMessage("저장했습니다.");
  }

  return (
    <div className="space-y-8">
      <section className="border border-[#eaeaea] p-6">
        <h2 className="text-lg font-medium">오버뷰 큰 칸</h2>
        <p className="mt-2 text-xs leading-5 text-[#8a8a8a]">
          대회 정보, 소식, 매장 안내, 커뮤니티 칸입니다. 흰 바탕 안의 무드톤 칸에 이름, 짧은 설명, 사진 또는 반복 영상, 더 알아보기가 들어갑니다. 사진은 칸에 맞춰 가운데 기준으로 채웁니다. 권장 1920×1080, 가로 16:9. 영상을 넣으면 소리가 꺼진 채로 반복되고, 사진보다 영상이 우선합니다. 비우면 각 목록의 대표 사진을 씁니다. 설명을 비우면 기본 문구가 보입니다.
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
            <input
              type="file"
              accept="video/*"
              onChange={(event) => {
                void onVideo(id, event.target.files?.[0]);
                event.target.value = "";
              }}
              className="mt-2 block text-xs"
            />
            <span className="mt-2 block text-xs leading-5 text-[#8a8a8a]">
              가로 16:9, 짧은 클립을 권합니다. 오버뷰에서는 소리 없이 반복되고, 바꾸면 전에 올린 파일은 자동으로 지웁니다. 영상을 내리면 큰 사진이 다시 보입니다.
            </span>
          </label>
          {draft[id].useUpload || videoFiles[id] ? (
            <p className="mt-2 text-sm">
              {draft[id].uploadName || "올린 영상"}
              <button type="button" className="ml-3 border border-[#111111] px-3 py-1.5 text-xs" onClick={() => void removeVideo(id)}>
                영상 내리기
              </button>
            </p>
          ) : null}
        </section>
      ))}
    </div>
  );
}
