"use client";

import { useEffect, useRef, useState } from "react";
import { ImageField } from "@/components/ImageField";
import { VideoThumb } from "@/components/VideoThumb";
import { inputClass, primaryButtonClass } from "@/components/formStyles";
import { clearVideoFile, saveVideoFile } from "@/lib/media-store";
import { createId } from "@/lib/runtime";
import { fetchYouTubeTitle, isPlaceholderTitle, isYouTubeUrl } from "@/lib/youtube-title";
import {
  createDefaultSettings,
  loadSiteSettings,
  saveSiteSettings,
  type PlayerMode,
  type SiteSettings,
  type VideoSlot,
} from "@/lib/site-settings";

export function MainStudio() {
  const [draft, setDraft] = useState<SiteSettings>(createDefaultSettings);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    setDraft(loadSiteSettings());
  }, []);

  async function onSlotFile(slotId: string, file: File | undefined) {
    setError("");
    if (!file) return;
    if (!file.type.startsWith("video/")) {
      setError("영상 파일만 올릴 수 있습니다.");
      return;
    }
    try {
      await saveVideoFile(file, slotId);
      setDraft((current) => applySlot(current, slotId, { useUpload: true, uploadName: file.name, mode: "ad" }));
      setMessage("파일을 올렸습니다. 저장을 눌러야 홈에 반영됩니다.");
    } catch {
      setError("영상 파일을 저장하지 못했습니다.");
    }
  }

  async function removeSlotFile(slotId: string) {
    await clearVideoFile(slotId);
    setDraft((current) => applySlot(current, slotId, { useUpload: false, uploadName: "" }));
  }

  function onSave() {
    saveSiteSettings({
      siteName: draft.siteName.trim() || "DAO DESK",
      tagline: draft.tagline.trim(),
      mark: draft.mark ?? "",
      player: draft.player,
      subs: draft.subs,
      slides: draft.slides,
    });
    setDraft(loadSiteSettings());
    setError("");
    setMessage("저장했습니다.");
  }

  return (
    <div className="space-y-8">
      <section className="border border-[#eaeaea] p-6">
        <h2 className="text-lg font-medium">이름</h2>
        <p className="mt-2 text-xs leading-5 text-[#8a8a8a]">
          이름과 보조 표기에는 이모지를 그대로 넣을 수 있습니다. 로고 사진은 정사각형 128×128px로 올리면 헤더에서 44×44로 선명하게 보입니다. 비우면 기본 마크를 씁니다.
        </p>
        <label className="mt-4 block text-sm">
          사이트 이름
          <input
            value={draft.siteName}
            onChange={(event) => setDraft({ ...draft, siteName: event.target.value })}
            className={inputClass}
          />
        </label>
        <label className="mt-4 block text-sm">
          보조 표기
          <input
            value={draft.tagline}
            onChange={(event) => setDraft({ ...draft, tagline: event.target.value })}
            className={inputClass}
          />
        </label>
        <ImageField
          label="로고 아이콘"
          value={draft.mark ?? ""}
          onChange={(mark) => setDraft({ ...draft, mark })}
          hint="권장 128×128px, 정사각형 1:1. 헤더에서는 잘리지 않고 가운데에 맞춥니다."
        />
      </section>
      <section className="border border-[#eaeaea] p-6">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-medium">슬라이드</h2>
          <button
            type="button"
            className="text-xs tracking-[0.14em] underline"
            onClick={() =>
              setDraft({
                ...draft,
                slides: [...draft.slides, { id: createId(), text: "", href: "" }],
              })
            }
          >
            항목 추가
          </button>
        </div>
        <ul className="mt-6 space-y-6">
          {draft.slides.map((slide) => (
            <li key={slide.id} className="border-t border-[#eaeaea] pt-4">
              <label className="block text-sm">
                문구
                <input
                  value={slide.text}
                  onChange={(event) =>
                    setDraft({
                      ...draft,
                      slides: draft.slides.map((item) =>
                        item.id === slide.id ? { ...item, text: event.target.value } : item,
                      ),
                    })
                  }
                  className={inputClass}
                />
              </label>
              <label className="mt-3 block text-sm">
                이동 주소
                <input
                  value={slide.href}
                  onChange={(event) =>
                    setDraft({
                      ...draft,
                      slides: draft.slides.map((item) =>
                        item.id === slide.id ? { ...item, href: event.target.value } : item,
                      ),
                    })
                  }
                  placeholder="/tournaments"
                  className={inputClass}
                />
              </label>
              <button
                type="button"
                className="mt-3 text-xs underline"
                onClick={() => setDraft({ ...draft, slides: draft.slides.filter((item) => item.id !== slide.id) })}
              >
                삭제
              </button>
            </li>
          ))}
        </ul>
      </section>
      <section className="border border-[#eaeaea] p-6">
        <h2 className="text-lg font-medium">영상</h2>
        <p className="mt-2 text-xs leading-5 text-[#8a8a8a]">
          메인과 서브 모두 유튜브 주소를 넣으면 제목이 이름 칸에 채워집니다. 비우면 다시 가져오고, 직접 고친 이름은 유지됩니다. 썸네일을 올리면 그 이미지를 먼저 쓰고, 비우면 유튜브 썸네일을 사용합니다. 홈의 큰 화면은 소리 없이 바로 재생됩니다.
        </p>
        <div className="mt-6 space-y-6">
          <VideoFields
            heading="메인"
            value={draft.player}
            onChange={(patch) => setDraft((current) => applySlot(current, "main", patch))}
            onFile={(file) => onSlotFile("main", file)}
            onRemoveFile={() => removeSlotFile("main")}
          />
          {draft.subs.map((slot, index) => (
            <VideoFields
              key={slot.id}
              heading={`서브 ${index + 1}`}
              value={slot}
              onChange={(patch) => setDraft((current) => applySlot(current, slot.id, patch))}
              onFile={(file) => onSlotFile(slot.id, file)}
              onRemoveFile={() => removeSlotFile(slot.id)}
            />
          ))}
        </div>
      </section>
      {error ? <p className="text-sm">{error}</p> : null}
      {message ? <p className="text-sm">{message}</p> : null}
      <button type="button" className={primaryButtonClass} onClick={onSave}>
        저장
      </button>
    </div>
  );
}

function applySlot(current: SiteSettings, slotId: string, patch: Partial<VideoSlot>): SiteSettings {
  if (slotId === "main") {
    const { id: _id, ...rest } = patch;
    return {
      ...current,
      player: {
        ...current.player,
        ...rest,
        title: rest.title ?? current.player.title,
        thumbnail: rest.thumbnail ?? current.player.thumbnail,
      },
    };
  }
  return {
    ...current,
    subs: current.subs.map((slot) => (slot.id === slotId ? { ...slot, ...patch } : slot)),
  };
}

function VideoFields({
  heading,
  value,
  onChange,
  onFile,
  onRemoveFile,
}: {
  heading: string;
  value: Pick<VideoSlot, "mode" | "videoUrl" | "soopUrl" | "uploadName"> & {
    title?: string;
    titleLocked?: boolean;
    thumbnail?: string;
  };
  onChange: (patch: Partial<VideoSlot>) => void;
  onFile: (file: File | undefined) => void;
  onRemoveFile: () => void;
}) {
  const modes: { id: PlayerMode; label: string }[] = [
    { id: "popular", label: "인기영상" },
    { id: "ad", label: "광고" },
    { id: "live", label: "실시간 영상" },
  ];
  const [note, setNote] = useState("");
  const request = useRef(0);
  const filledUrl = useRef("");
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;
  const url = value.videoUrl.trim();
  const title = value.title ?? "";
  const titleLocked = value.titleLocked;

  useEffect(() => {
    if (value.mode !== "popular") {
      setNote("");
      return;
    }
    if (!url) {
      setNote("");
      return;
    }
    const placeholder = isPlaceholderTitle(title);
    if ((titleLocked === true || (titleLocked !== false && title.trim().length > 0)) && !placeholder) {
      setNote("직접 입력한 이름입니다. 비우면 영상 제목을 다시 가져옵니다.");
      return;
    }
    if (!isYouTubeUrl(url)) {
      setNote("유튜브 주소가 아니면 제목을 가져오지 않습니다. 이름은 직접 입력해 주세요.");
      return;
    }
    if (titleLocked === false && !placeholder && filledUrl.current === url) {
      setNote("가져온 제목입니다. 필요하면 수정할 수 있습니다.");
      return;
    }

    const current = request.current + 1;
    request.current = current;
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      setNote("제목을 가져오는 중입니다.");
      fetchYouTubeTitle(url, controller.signal)
        .then((fetched) => {
          if (request.current !== current) return;
          filledUrl.current = url;
          if (fetched !== title || titleLocked !== false) onChangeRef.current({ title: fetched, titleLocked: false });
          setNote("가져온 제목입니다. 필요하면 수정할 수 있습니다.");
        })
        .catch((error: unknown) => {
          if (request.current !== current) return;
          if (error instanceof DOMException && error.name === "AbortError") return;
          setNote("제목을 가져오지 못했습니다. 이름은 직접 입력해 주세요.");
        });
    }, 400);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [title, titleLocked, url, value.mode]);

  return (
    <div className="border border-[#eaeaea] p-4">
      <h3 className="text-sm font-medium">{heading}</h3>
      <label className="mt-4 block text-sm">
        이름
        <input
          value={title}
          onChange={(event) => {
            const next = event.target.value;
            request.current += 1;
            onChange({ title: next, titleLocked: next.trim().length > 0 });
          }}
          placeholder="비워 두면 유튜브 제목을 가져옵니다"
          className={inputClass}
        />
      </label>
      {note ? <p className="mt-2 text-xs leading-5 text-[#8a8a8a]">{note}</p> : null}
      <div className="mt-4 flex flex-wrap gap-3 text-sm">
        {modes.map((mode) => (
          <button
            key={mode.id}
            type="button"
            onClick={() => onChange({ mode: mode.id })}
            className={value.mode === mode.id ? "bg-[#111111] px-3 py-1.5 text-white" : "border border-[#111111] px-3 py-1.5"}
          >
            {mode.label}
          </button>
        ))}
      </div>
      {value.mode === "live" ? (
        <label className="mt-4 block text-sm">
          SOOP 방송 주소
          <input
            value={value.soopUrl}
            onChange={(event) => onChange({ soopUrl: event.target.value })}
            placeholder="https://play.sooplive.co.kr/아이디/방송번호"
            className={inputClass}
          />
        </label>
      ) : value.mode === "ad" ? (
        <>
          <label className="mt-4 block text-sm">
            영상 파일
            <input type="file" accept="video/*" onChange={(event) => onFile(event.target.files?.[0])} className="mt-2 block text-xs" />
            <span className="mt-2 block text-xs leading-5 text-[#8a8a8a]">권장 가로 16:9. 이 브라우저에만 저장되며, 10초 이동과 구간 탐색은 이 파일 재생에서만 됩니다.</span>
          </label>
          {value.uploadName ? (
            <p className="mt-2 text-sm">
              {value.uploadName}
              <button type="button" className="ml-3 underline" onClick={onRemoveFile}>
                파일 삭제
              </button>
            </p>
          ) : (
            <p className="mt-2 text-xs text-[#8a8a8a]">파일을 올리면 이 칸에서 재생됩니다.</p>
          )}
        </>
      ) : (
        <label className="mt-4 block text-sm">
          인기영상 주소
          <input
            value={value.videoUrl}
            onChange={(event) => onChange({ videoUrl: event.target.value })}
            placeholder="YouTube 주소 또는 영상 파일 주소"
            className={inputClass}
          />
        </label>
      )}
      <ImageField
        label="썸네일"
        value={value.thumbnail ?? ""}
        hint="영상 썸네일. 권장 1280×720px, 가로 16:9. 칸은 가운데 기준으로 채웁니다. 비우면 유튜브 썸네일을 가져옵니다."
        clearLabel="자동 썸네일로 되돌리기"
        onChange={(thumbnail) => onChange({ thumbnail })}
      />
      {value.thumbnail?.trim() || !isYouTubeUrl(url) ? null : (
        <div className="mt-4">
          <p className="text-xs text-[#8a8a8a]">자동 썸네일 미리보기</p>
          <div className="mt-2 max-w-sm border border-[#eaeaea]">
            <VideoThumb custom="" pageUrl={url} alt={title || heading} />
          </div>
        </div>
      )}
    </div>
  );
}
