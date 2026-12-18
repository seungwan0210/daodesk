"use client";

import { useEffect, useRef, useState } from "react";
import { ImageField } from "@/components/ImageField";
import { VideoThumb } from "@/components/VideoThumb";
import { inputClass, primaryButtonClass } from "@/components/formStyles";
import { clearVideoFile, loadVideoUrl, saveVideoFile } from "@/lib/media-store";
import { createId } from "@/lib/runtime";
import { fetchYouTubeTitle, isPlaceholderTitle, isYouTubeUrl } from "@/lib/youtube-title";
import {
  SITE_SETTINGS_EVENT,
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
  const [files, setFiles] = useState<Record<string, boolean>>({});
  const [progress, setProgress] = useState<Record<string, number>>({});
  const draftRef = useRef(draft);
  draftRef.current = draft;

  useEffect(() => {
    setDraft(loadSiteSettings());
    const sync = () => {
      const ids = ["main", ...loadSiteSettings().subs.map((slot) => slot.id)];
      setFiles(Object.fromEntries(ids.map((id) => [id, Boolean(loadVideoUrl(id))])));
    };
    sync();
    window.addEventListener(SITE_SETTINGS_EVENT, sync);
    return () => window.removeEventListener(SITE_SETTINGS_EVENT, sync);
  }, []);

  function commitSlot(slotId: string, patch: Partial<VideoSlot>) {
    const next = applySlot(draftRef.current, slotId, patch);
    saveSiteSettings({ player: next.player, subs: next.subs });
    setDraft(next);
  }

  async function onSlotFile(slotId: string, file: File | undefined) {
    setError("");
    setMessage("");
    if (!file) return;
    if (!isVideoFile(file)) {
      setError("영상 파일만 올릴 수 있습니다.");
      return;
    }
    setProgress((current) => ({ ...current, [slotId]: 0 }));
    try {
      await saveVideoFile(file, slotId, (percent) => setProgress((current) => ({ ...current, [slotId]: percent })));
      commitSlot(slotId, { useUpload: true, uploadName: file.name, mode: "ad" });
      setMessage("영상을 올렸습니다. 전에 올린 영상 파일은 지웠습니다.");
    } catch {
      setError("영상 파일을 저장하지 못했습니다.");
    } finally {
      setProgress((current) => {
        const next = { ...current };
        delete next[slotId];
        return next;
      });
    }
  }

  async function removeSlotFile(slotId: string) {
    setError("");
    try {
      await clearVideoFile(slotId);
      commitSlot(slotId, { useUpload: false, uploadName: "" });
      setMessage("올린 영상을 내렸습니다. 저장소 파일도 지웠습니다.");
    } catch {
      setError("영상 파일을 지우지 못했습니다. 다시 시도해 주세요.");
    }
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
            hasFile={Boolean(files.main) || draft.player.useUpload}
            progress={progress.main}
          />
          {draft.subs.map((slot, index) => (
            <VideoFields
              key={slot.id}
              heading={`서브 ${index + 1}`}
              value={slot}
              onChange={(patch) => setDraft((current) => applySlot(current, slot.id, patch))}
              onFile={(file) => onSlotFile(slot.id, file)}
              onRemoveFile={() => removeSlotFile(slot.id)}
              hasFile={Boolean(files[slot.id]) || slot.useUpload}
              progress={progress[slot.id]}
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

function isVideoFile(file: File) {
  if (file.type.startsWith("video/")) return true;
  return /\.(mp4|webm|ogg|mov|m4v)$/i.test(file.name);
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
  hasFile,
  progress,
}: {
  hasFile: boolean;
  progress?: number;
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
  const [confirmRemove, setConfirmRemove] = useState(false);
  const uploading = progress !== undefined;
  const stored: Record<PlayerMode, boolean> = {
    popular: Boolean(value.videoUrl.trim()),
    ad: hasFile,
    live: Boolean(value.soopUrl.trim()),
  };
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
            <span className={`ml-1.5 text-[10px] ${value.mode === mode.id ? "text-white/70" : "text-[#8a8a8a]"}`}>{stored[mode.id] ? "있음" : "비어 있음"}</span>
          </button>
        ))}
      </div>
      <p className="mt-2 text-xs leading-5 text-[#8a8a8a]">
        고른 방식 하나만 홈에 나옵니다. 다른 방식에 넣어 둔 주소나 파일은 그대로 보관되어, 다시 고르면 바로 씁니다. 방식을 바꾼 뒤에는 아래 저장을 눌러 주세요.
      </p>
      {value.mode === "live" ? (
        <div className="mt-4">
          <label className="block text-sm">
            SOOP 방송 주소
            <input
              value={value.soopUrl}
              onChange={(event) => onChange({ soopUrl: event.target.value })}
              placeholder="https://play.sooplive.co.kr/아이디/방송번호"
              className={inputClass}
            />
          </label>
          {value.soopUrl.trim() ? (
            <button type="button" className="mt-2 text-xs underline" onClick={() => onChange({ soopUrl: "" })}>
              SOOP 주소 비우기
            </button>
          ) : null}
        </div>
      ) : value.mode === "ad" ? (
        <>
          <label className="mt-4 block text-sm">
            {hasFile ? "다른 영상으로 바꾸기" : "영상 파일"}
            <input
              type="file"
              accept="video/*"
              disabled={uploading}
              onChange={(event) => {
                onFile(event.target.files?.[0]);
                event.target.value = "";
              }}
              className="mt-2 block text-xs"
            />
            <span className="mt-2 block text-xs leading-5 text-[#8a8a8a]">
              권장 가로 16:9. 썸네일은 없어도 됩니다. 파일을 올리면 바로 저장되고, 바꾸면 전에 올린 파일은 자동으로 지웁니다. 긴 영상은 전송 비용이 크니 유튜브 주소를 권합니다.
            </span>
          </label>
          {uploading ? (
            <div className="mt-3" role="status">
              <div className="h-1 bg-[#eaeaea]">
                <div className="h-1 bg-[#111111] transition-[width]" style={{ width: `${progress}%` }} />
              </div>
              <p className="mt-1 text-xs">올리는 중 {progress}% · 끝날 때까지 이 화면을 닫지 마세요.</p>
            </div>
          ) : hasFile ? (
            <p className="mt-3 flex flex-wrap items-center gap-3 text-sm">
              <span>{value.uploadName || "올린 영상"}</span>
              {confirmRemove ? (
                <>
                  <button
                    type="button"
                    className="bg-[#111111] px-3 py-1.5 text-xs text-white"
                    onClick={() => {
                      setConfirmRemove(false);
                      onRemoveFile();
                    }}
                  >
                    정말 내리기
                  </button>
                  <button type="button" className="text-xs underline" onClick={() => setConfirmRemove(false)}>
                    취소
                  </button>
                </>
              ) : (
                <button type="button" className="border border-[#111111] px-3 py-1.5 text-xs" onClick={() => setConfirmRemove(true)}>
                  영상 내리기
                </button>
              )}
            </p>
          ) : (
            <p className="mt-2 text-xs text-[#8a8a8a]">파일을 올리면 이 칸에서 재생됩니다.</p>
          )}
        </>
      ) : (
        <div className="mt-4">
          <label className="block text-sm">
            인기영상 주소
            <input
              value={value.videoUrl}
              onChange={(event) => onChange({ videoUrl: event.target.value })}
              placeholder="YouTube 주소 또는 영상 파일 주소"
              className={inputClass}
            />
          </label>
          {value.videoUrl.trim() ? (
            <button type="button" className="mt-2 text-xs underline" onClick={() => onChange(titleLocked === true ? { videoUrl: "" } : { videoUrl: "", title: "", titleLocked: false })}>
              유튜브 주소 비우기
            </button>
          ) : null}
        </div>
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
