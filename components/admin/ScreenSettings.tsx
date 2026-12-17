"use client";

import { useEffect, useState } from "react";
import { ghostButtonClass, inputClass, primaryButtonClass } from "@/components/formStyles";
import { clearVideoFile, saveVideoFile } from "@/lib/media-store";
import { createId } from "@/lib/runtime";
import {
  createDefaultSettings,
  loadSiteSettings,
  saveSiteSettings,
  type ExternalLink,
  type LinkIcon,
  type SiteSettings,
} from "@/lib/site-settings";

const iconOptions: { id: LinkIcon; label: string }[] = [
  { id: "soop", label: "SOOP" },
  { id: "youtube", label: "YouTube" },
  { id: "instagram", label: "Instagram" },
  { id: "link", label: "일반 링크" },
];

export function ScreenSettings() {
  const [draft, setDraft] = useState<SiteSettings>(createDefaultSettings);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    setDraft(loadSiteSettings());
  }, []);

  function updateLink(id: string, patch: Partial<ExternalLink>) {
    setDraft((current) => ({
      ...current,
      links: current.links.map((item) => (item.id === id ? { ...item, ...patch } : item)),
    }));
    setMessage("");
  }

  async function onFile(file: File | undefined) {
    setError("");
    setMessage("");
    if (!file) return;
    if (!file.type.startsWith("video/")) {
      setError("영상 파일만 올릴 수 있습니다.");
      return;
    }
    try {
      await saveVideoFile(file);
      setDraft((current) => ({
        ...current,
        player: { ...current.player, useUpload: true, uploadName: file.name, mode: "ad" },
      }));
      setMessage("파일을 이 브라우저에 올렸습니다. 아래 저장을 눌러야 메인에 반영됩니다.");
    } catch {
      setError("영상 파일을 저장하지 못했습니다.");
    }
  }

  async function removeFile() {
    await clearVideoFile();
    setDraft((current) => ({
      ...current,
      player: { ...current.player, useUpload: false, uploadName: "" },
    }));
    setMessage("올린 영상을 지웠습니다. 저장을 누르면 메인에서도 빠집니다.");
  }

  function onSave() {
    const links = draft.links.filter((item) => item.label.trim() || item.href.trim());
    const invalid = links.find((item) => !/^https?:\/\//i.test(item.href.trim()) || !item.label.trim());
    if (invalid) {
      setError("외부 링크는 이름과 http로 시작하는 주소가 모두 필요합니다.");
      setMessage("");
      return;
    }
    saveSiteSettings({
      siteName: draft.siteName,
      tagline: draft.tagline,
      links: links.map((item) => ({ ...item, label: item.label.trim(), href: item.href.trim() })),
      player: draft.player,
      noticeBar: draft.noticeBar,
      home: draft.home,
    });
    setError("");
    setMessage("헤더와 메인 화면에 반영했습니다.");
  }

  return (
    <section className="mb-10 rounded-2xl border-2 border-line bg-card p-5">
      <h2 className="text-lg font-black">화면 설정</h2>
      <p className="mt-1 text-sm leading-6 text-muted">
        이름, 오른쪽 외부 링크, 공지 바, 메인 영상을 저장하면 바로 반영됩니다. 설정은 이
        브라우저에 남고, 영상 파일만 용량 때문에 같은 브라우저의 파일 저장소에 둡니다.
      </p>

      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <label className="block text-sm font-semibold">
          사이트 이름
          <input
            value={draft.siteName}
            onChange={(event) => setDraft({ ...draft, siteName: event.target.value })}
            className={inputClass}
          />
        </label>
        <label className="block text-sm font-semibold">
          영문 표기
          <input
            value={draft.tagline}
            onChange={(event) => setDraft({ ...draft, tagline: event.target.value })}
            className={inputClass}
          />
        </label>
      </div>

      <div className="mt-6">
        <div className="flex items-center justify-between gap-3">
          <h3 className="font-black">상단 오른쪽 외부 링크</h3>
          <button
            type="button"
            className={ghostButtonClass}
            onClick={() =>
              setDraft((current) => ({
                ...current,
                links: [
                  ...current.links,
                  {
                    id: createId(),
                    label: "",
                    href: "https://",
                    icon: "link",
                    visible: true,
                  },
                ],
              }))
            }
          >
            링크 추가
          </button>
        </div>
        <ul className="mt-3 space-y-3">
          {draft.links.map((link) => (
            <li key={link.id} className="rounded-xl border-2 border-line p-3">
              <div className="grid gap-3 md:grid-cols-[1fr_1.4fr_140px_auto]">
                <input
                  value={link.label}
                  aria-label="링크 이름"
                  placeholder="이름"
                  onChange={(event) => updateLink(link.id, { label: event.target.value })}
                  className={inputClass}
                />
                <input
                  value={link.href}
                  aria-label="링크 주소"
                  placeholder="https://"
                  onChange={(event) => updateLink(link.id, { href: event.target.value })}
                  className={inputClass}
                />
                <select
                  value={link.icon}
                  aria-label="아이콘"
                  onChange={(event) =>
                    updateLink(link.id, { icon: event.target.value as LinkIcon })
                  }
                  className={inputClass}
                >
                  {iconOptions.map((option) => (
                    <option key={option.id} value={option.id}>
                      {option.label}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  className="text-sm font-bold text-red"
                  onClick={() =>
                    setDraft((current) => ({
                      ...current,
                      links: current.links.filter((item) => item.id !== link.id),
                    }))
                  }
                >
                  삭제
                </button>
              </div>
              <label className="mt-3 inline-flex items-center gap-2 text-sm font-semibold">
                <input
                  type="checkbox"
                  className="h-4 w-4 accent-amber"
                  checked={link.visible}
                  onChange={(event) => updateLink(link.id, { visible: event.target.checked })}
                />
                헤더에 보이기
              </label>
            </li>
          ))}
        </ul>
      </div>

      <div className="mt-6">
        <h3 className="font-black">메인 공지 바</h3>
        <label className="mt-3 inline-flex items-center gap-2 text-sm font-semibold">
          <input
            type="checkbox"
            className="h-4 w-4 accent-amber"
            checked={draft.noticeBar.visible}
            onChange={(event) =>
              setDraft({
                ...draft,
                noticeBar: { ...draft.noticeBar, visible: event.target.checked },
              })
            }
          />
          메인 화면 위에 공지 바 보이기
        </label>
        <textarea
          value={draft.noticeBar.text}
          onChange={(event) =>
            setDraft({ ...draft, noticeBar: { ...draft.noticeBar, text: event.target.value } })
          }
          rows={2}
          className={inputClass}
        />
      </div>

      <div className="mt-6">
        <h3 className="font-black">메인 소개 문구</h3>
        <label className="mt-3 block text-sm font-semibold">
          작은 제목
          <input
            value={draft.home.eyebrow}
            onChange={(event) =>
              setDraft({ ...draft, home: { ...draft.home, eyebrow: event.target.value } })
            }
            className={inputClass}
          />
        </label>
        <label className="mt-3 block text-sm font-semibold">
          큰 제목
          <input
            value={draft.home.title}
            onChange={(event) =>
              setDraft({ ...draft, home: { ...draft.home, title: event.target.value } })
            }
            className={inputClass}
          />
        </label>
        <label className="mt-3 block text-sm font-semibold">
          설명
          <textarea
            value={draft.home.description}
            onChange={(event) =>
              setDraft({ ...draft, home: { ...draft.home, description: event.target.value } })
            }
            rows={3}
            className={inputClass}
          />
        </label>
      </div>

      <div className="mt-6">
        <h3 className="font-black">메인 영상</h3>
        <div className="mt-3 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() =>
              setDraft({ ...draft, player: { ...draft.player, mode: "popular" } })
            }
            className={`rounded-full border-2 px-3 py-1.5 text-sm font-bold ${
              draft.player.mode === "popular" ? "border-amber bg-amber text-white" : "border-line"
            }`}
          >
            평상시 영상
          </button>
          <button
            type="button"
            onClick={() =>
              setDraft({ ...draft, player: { ...draft.player, mode: "live" } })
            }
            className={`rounded-full border-2 px-3 py-1.5 text-sm font-bold ${
              draft.player.mode === "live" ? "border-blue bg-blue text-white" : "border-line"
            }`}
          >
            SOOP 실시간 방송
          </button>
        </div>
        <label className="mt-4 block text-sm font-semibold">
          유튜브 또는 mp4 주소
          <input
            value={draft.player.videoUrl}
            onChange={(event) =>
              setDraft({ ...draft, player: { ...draft.player, videoUrl: event.target.value } })
            }
            placeholder="https://www.youtube.com/watch?v=영상ID"
            className={inputClass}
          />
        </label>
        <label className="mt-4 block text-sm font-semibold">
          영상 파일
          <input
            type="file"
            accept="video/*"
            onChange={(event) => onFile(event.target.files?.[0])}
            className={`${inputClass} file:mr-3 file:rounded-full file:border-0 file:bg-amber file:px-3 file:py-1 file:text-sm file:font-bold file:text-ink`}
          />
        </label>
        {draft.player.uploadName ? (
          <p className="mt-2 text-sm text-muted">
            올린 파일: {draft.player.uploadName}
            <button type="button" className="ml-3 font-bold text-red" onClick={removeFile}>
              파일 삭제
            </button>
          </p>
        ) : (
          <p className="mt-2 text-sm text-muted">올린 파일이 없습니다. 파일이 있으면 주소보다 먼저 재생됩니다.</p>
        )}
        <label className="mt-4 block text-sm font-semibold">
          SOOP 방송 주소
          <input
            value={draft.player.soopUrl}
            onChange={(event) =>
              setDraft({ ...draft, player: { ...draft.player, soopUrl: event.target.value } })
            }
            placeholder="https://play.sooplive.co.kr/아이디/방송번호"
            className={inputClass}
          />
        </label>
        <p className="mt-2 text-xs leading-5 text-muted">
          시청 페이지 주소를 넣으면 끝에 /embed 를 붙여 메인에 넣습니다. 방송이 없거나 담기가
          막히면 안내와 SOOP에서 열기 버튼이 나옵니다.
        </p>
      </div>

      {error ? <p className="mt-4 text-sm font-semibold text-red">{error}</p> : null}
      {message ? <p className="mt-4 text-sm font-semibold text-blue">{message}</p> : null}
      <button type="button" className={`mt-5 ${primaryButtonClass}`} onClick={onSave}>
        화면 설정 저장
      </button>
    </section>
  );
}
