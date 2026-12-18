"use client";

import { useEffect, useState } from "react";
import { AssetView } from "@/components/AssetView";
import { ImageField } from "@/components/ImageField";
import { ghostButtonClass, inputClass, primaryButtonClass } from "@/components/formStyles";
import { useSiteSettings } from "@/components/useSiteSettings";
import { Empty, Hot, PreviewShell, SpotBadge, useSpotLink, type KitDevice, type SpotPlace } from "@/components/admin/PreviewKit";
import { readImageFile } from "@/lib/image-data";
import { createId } from "@/lib/runtime";
import { NEWS_EVENT, deleteCustomNews, loadCustomNews, loadNewsFeed, upsertCustomNews, type FeedPost } from "@/lib/news-store";
import { deleteAsset, forgetAssets, putAsset } from "@/lib/media-store";
import { formatDateLabel } from "@/lib/format";
import { applyNewsOverrides, loadSiteSettings, saveSiteSettings } from "@/lib/site-settings";
import type { NewsCategory, NewsFact, NewsLink } from "@/types";

const quietButton = ghostButtonClass;
const rowAction =
  "border border-[#111111] px-2.5 py-1.5 text-[11px] tracking-[0.08em] transition hover:bg-[#f7f7f7]";

export function NewsStudio() {
  const { settings } = useSiteSettings();
  const [posts, setPosts] = useState<FeedPost[]>([]);
  const [editing, setEditing] = useState<FeedPost | null>(null);
  const [message, setMessage] = useState("");
  const [pendingDelete, setPendingDelete] = useState<string | null>(null);

  useEffect(() => {
    const sync = () =>
      setPosts(loadNewsFeed().filter((post) => !loadSiteSettings().hiddenNewsIds.includes(post.id)));
    sync();
    window.addEventListener(NEWS_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(NEWS_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  const visible = posts.map((post) => ({ ...applyNewsOverrides([post], settings)[0], custom: post.custom }));

  function save(post: FeedPost, close: boolean) {
    const title = post.title.trim();
    if (!title) {
      setMessage("제목을 입력해 주세요.");
      return;
    }
    const body = post.body.map((line) => line.trim()).filter(Boolean);
    const detailImages = (post.detailImages ?? []).map((src) => src.trim()).filter(Boolean);
    const facts = (post.facts ?? [])
      .map((item) => ({ ...item, label: item.label.trim(), value: item.value.trim() }))
      .filter((item) => item.label || item.value);
    const link: NewsLink = {
      label: post.link?.label.trim() ?? "",
      href: post.link?.href.trim() ?? "",
    };
    const patch = {
      title,
      summary: post.summary,
      category: post.category,
      date: post.date.trim() || formatDateLabel(),
      tags: (post.tags ?? []).map((tag) => tag.trim().replace(/^#+/, "")).filter(Boolean),
      body,
      image: post.image ?? "",
      backgroundImage: post.backgroundImage ?? "",
      detailImages,
      facts,
      link,
    };
    if (post.custom) {
      upsertCustomNews({ ...post, ...patch, id: post.id });
    } else {
      const current = loadSiteSettings();
      saveSiteSettings({
        news: {
          ...current.news,
          [post.id]: patch,
        },
      });
    }
    setEditing({ ...post, ...patch, custom: post.custom });
    setMessage("저장했습니다.");
    if (close) setEditing(null);
  }

  async function remove(post: FeedPost) {
    const saved = !post.custom || loadCustomNews().some((item) => item.id === post.id);
    if (!saved) {
      setEditing(null);
      return;
    }
    try {
      await forgetAssets([post.image, post.backgroundImage, ...(post.detailImages ?? [])]);
    } catch {
      setMessage("사진을 지우지 못했습니다. 소식은 그대로 두었습니다.");
      return;
    }
    if (post.custom) deleteCustomNews(post.id);
    else {
      const current = loadSiteSettings();
      saveSiteSettings({ hiddenNewsIds: [...current.hiddenNewsIds, post.id] });
      setPosts((current) => current.filter((item) => item.id !== post.id));
    }
    setEditing(null);
    setPendingDelete(null);
  }

  function create() {
    setMessage("");
    setPendingDelete(null);
    setEditing({
      id: createId(),
      category: "소식",
      title: "",
      summary: "",
      body: [""],
      date: formatDateLabel(),
      custom: true,
    });
  }

  if (editing) {
    return (
      <div>
        <NewsForm
          key={editing.id}
          post={editing}
          message={message}
          onChange={setEditing}
          onSave={() => save(editing, false)}
          onSaveAndClose={() => save(editing, true)}
          onClose={() => {
            setMessage("");
            setEditing(null);
          }}
          onDelete={() => remove(editing)}
        />
      </div>
    );
  }

  return (
    <section>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-lg font-medium">소식</h2>
          <p className="mt-2 text-sm leading-6 text-[#8a8a8a]">소식을 고르면 입력과 상세 화면을 함께 봅니다. 저장해야 소식 목록에 올라갑니다.</p>
        </div>
        <button type="button" className={primaryButtonClass} onClick={create}>
          새 소식
        </button>
      </div>
      {message ? <p className="mt-4 text-sm">{message}</p> : null}
      <ul className="mt-6 border-t border-[#eaeaea]">
        {visible.map((post, index) => (
          <li key={post.id} className="flex flex-wrap items-center gap-3 border-b border-[#eaeaea] py-4 text-sm">
            <span className="w-8 tabular-nums text-[#8a8a8a]">{String(index + 1).padStart(2, "0")}</span>
            <span className="border border-[#111111] px-1.5 py-0.5 text-[11px] tracking-[0.08em]">{post.category}</span>
            <button type="button" className="min-w-0 flex-1 text-left font-medium hover:underline" onClick={() => setEditing(post)}>
              {post.title}
            </button>
            <span className="text-xs text-[#8a8a8a]">{post.date}</span>
            <button type="button" className={rowAction} onClick={() => setEditing(post)}>
              수정
            </button>
            {pendingDelete === post.id ? (
              <button
                type="button"
                className="bg-[#111111] px-2.5 py-1.5 text-[11px] tracking-[0.08em] text-white"
                onClick={() => remove(post)}
              >
                정말 삭제
              </button>
            ) : (
              <button type="button" className={rowAction} onClick={() => setPendingDelete(post.id)}>
                삭제
              </button>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}

function NewsForm({
  post,
  message,
  onChange,
  onSave,
  onSaveAndClose,
  onClose,
  onDelete,
}: {
  post: FeedPost;
  message: string;
  onChange: (post: FeedPost) => void;
  onSave: () => void;
  onSaveAndClose: () => void;
  onClose: () => void;
  onDelete: () => void;
}) {
  const [confirmDelete, setConfirmDelete] = useState(false);
  const ready = Boolean(post.title.trim());
  const link = useSpotLink(newsPlaces, "card");

  return (
    <section ref={link.formRef}>
      <div className="relative z-20 flex flex-wrap items-center gap-2">
        <button type="button" className={quietButton} onClick={onClose}>
          ← 뒤로가기
        </button>
        <button type="button" className={primaryButtonClass} onClick={onSave} disabled={!ready}>
          저장
        </button>
        <button type="button" className={quietButton} onClick={onSaveAndClose} disabled={!ready}>
          저장 후 돌아가기
        </button>
        {message ? <p className="text-sm">{message}</p> : null}
      </div>
      <div className="mt-4">
        {confirmDelete ? (
          <button type="button" className="bg-[#111111] px-3 py-2 text-xs tracking-[0.12em] text-white" onClick={onDelete}>
            정말 삭제
          </button>
        ) : (
          <button type="button" className="text-xs underline" onClick={() => setConfirmDelete(true)}>
            이 소식 삭제
          </button>
        )}
      </div>
      <div className="mt-6 lg:grid lg:grid-cols-[minmax(0,0.92fr)_minmax(0,1.08fr)] lg:items-start lg:gap-8">
        <div className="lg:pb-[calc(100dvh-14rem)]">
          <div className="grid gap-4 sm:grid-cols-2">
            <label id="editor-spot-category" data-spot="category" className="block scroll-mt-40 text-sm">
              카테고리
              <NewsBadge spot="category" />
              <select
                value={post.category}
                onChange={(event) => onChange({ ...post, category: event.target.value as NewsCategory })}
                className={inputClass}
              >
                <option value="소식">소식</option>
                <option value="공지">공지</option>
              </select>
            </label>
            <label id="editor-spot-date" data-spot="date" className="block scroll-mt-40 text-sm">
              날짜
              <NewsBadge spot="date" />
              <input value={post.date} onChange={(event) => onChange({ ...post, date: event.target.value })} className={inputClass} />
            </label>
          </div>
          <label id="editor-spot-title" data-spot="title" className="mt-4 block scroll-mt-40 text-sm">
            제목
            <NewsBadge spot="title" />
            <input value={post.title} onChange={(event) => onChange({ ...post, title: event.target.value })} className={inputClass} />
          </label>
          <label id="editor-spot-summary" data-spot="summary" className="mt-4 block scroll-mt-40 text-sm">
            요약
            <NewsBadge spot="summary" />
            <input value={post.summary} onChange={(event) => onChange({ ...post, summary: event.target.value })} className={inputClass} />
          </label>
          <div id="editor-spot-tags" data-spot="tags" className="scroll-mt-40">
            <TagEditor tags={post.tags ?? []} onChange={(tags) => onChange({ ...post, tags })} />
          </div>
          <div id="editor-spot-image" data-spot="image" className="scroll-mt-40">
            <ImageField
              label={<>목록 썸네일 <NewsBadge spot="image" /></>}
              value={post.image ?? ""}
              onChange={(image) => onChange({ ...post, image })}
              hint="목록 카드용. 권장 1600×900px, 가로 16:9. 카드에서는 가운데 기준으로 잘라 고정 칸에 맞춥니다. 상세에서는 잘리지 않고 전체가 보입니다."
            />
          </div>
          <div id="editor-spot-detailImages" data-spot="detailImages" className="scroll-mt-40">
            <DetailImages images={post.detailImages ?? []} onChange={(detailImages) => onChange({ ...post, detailImages })} />
          </div>
          <div id="editor-spot-facts" data-spot="facts" className="scroll-mt-40">
            <FactEditor facts={post.facts ?? []} onChange={(facts) => onChange({ ...post, facts })} />
          </div>
          <div id="editor-spot-link" data-spot="link" className="scroll-mt-40">
          <label className="mt-8 block text-sm">
            바로가기 문구
            <NewsBadge spot="link" />
            <input
              value={post.link?.label ?? ""}
              onChange={(event) => onChange({ ...post, link: { label: event.target.value, href: post.link?.href ?? "" } })}
              placeholder="엔트리 신청"
              className={inputClass}
            />
          </label>
          <label className="mt-4 block text-sm">
            바로가기 주소
            <input
              value={post.link?.href ?? ""}
              onChange={(event) => onChange({ ...post, link: { label: post.link?.label ?? "", href: event.target.value } })}
              placeholder="/tournaments 또는 https://"
              className={inputClass}
            />
          </label>
          <p className="mt-2 text-xs leading-5 text-[#8a8a8a]">문구와 주소를 모두 적으면 핵심 안내 아래에 버튼이 나옵니다.</p>
          </div>
          <label id="editor-spot-body" data-spot="body" className="mt-8 block scroll-mt-40 text-sm">
            본문
            <NewsBadge spot="body" />
            <textarea
              value={post.body.join("\n")}
              onChange={(event) => onChange({ ...post, body: event.target.value.split("\n") })}
              rows={6}
              placeholder="문단은 줄을 바꿔 구분합니다."
              className={inputClass}
            />
          </label>
        </div>
        <div className="mt-8 lg:mt-0 lg:self-stretch">
          <div className="lg:sticky lg:top-[12.25rem] lg:flex lg:max-h-[calc(100dvh-13.5rem)] lg:flex-col">
            <NewsPreview
              post={post}
              spot={link.spot}
              view={link.view}
              device={link.device}
              onPick={link.pick}
              onView={link.setView}
              onDevice={link.setDevice}
            />
          </div>
        </div>
      </div>
    </section>
  );
}

function DetailImages({ images, onChange }: { images: string[]; onChange: (images: string[]) => void }) {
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
    setProgress(next.length > images.length ? `${next.length - images.length}장을 목록에 넣었습니다. 저장하면 상세 화면에 반영됩니다.` : "");
  }

  function addUrl() {
    const href = url.trim();
    if (!href) return;
    onChange([...images, href]);
    setUrl("");
  }

  return (
    <div className="mt-8 border-t border-[#eaeaea] pt-6">
      <h3 className="text-sm font-medium">상세 본문 이미지<NewsBadge spot="detailImages" /></h3>
      <p className="mt-2 text-xs leading-5 text-[#8a8a8a]">
        본문 사진. 권장 가로 1600px, 세로는 자유. 상세 본문에서는 잘리지 않고 전체가 보입니다.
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
            <AssetView src={src} alt="" className="max-h-64 w-full bg-[#f7f7f7] object-contain" />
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

function FactEditor({ facts, onChange }: { facts: NewsFact[]; onChange: (facts: NewsFact[]) => void }) {
  function update(id: string, patch: Partial<NewsFact>) {
    onChange(facts.map((item) => (item.id === id ? { ...item, ...patch } : item)));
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
      <h3 className="text-sm font-medium">핵심 안내<NewsBadge spot="facts" /></h3>
      <p className="mt-2 text-xs leading-5 text-[#8a8a8a]">일정, 장소, 대상 기종처럼 항목명과 내용을 짝으로 넣습니다.</p>
      <ul className="mt-4 space-y-4">
        {facts.map((item, index) => (
          <li key={item.id} className="border-l-2 border-[#111111] pl-4">
            <label className="block text-sm">
              항목명
              <input value={item.label} onChange={(event) => update(item.id, { label: event.target.value })} className={inputClass} />
            </label>
            <label className="mt-3 block text-sm">
              내용
              <textarea
                value={item.value}
                onChange={(event) => update(item.id, { value: event.target.value })}
                rows={2}
                className={inputClass}
              />
            </label>
            <div className="mt-2 flex gap-3 text-xs">
              <button type="button" className="underline" onClick={() => move(index, -1)}>
                위로
              </button>
              <button type="button" className="underline" onClick={() => move(index, 1)}>
                아래로
              </button>
              <button type="button" className="underline" onClick={() => onChange(facts.filter((fact) => fact.id !== item.id))}>
                삭제
              </button>
            </div>
          </li>
        ))}
      </ul>
      <button
        type="button"
        className="mt-4 text-xs underline"
        onClick={() => onChange([...facts, { id: createId(), label: "", value: "" }])}
      >
        항목 추가
      </button>
    </div>
  );
}

function TagEditor({ tags, onChange }: { tags: string[]; onChange: (tags: string[]) => void }) {
  const [draft, setDraft] = useState("");

  function add(raw: string) {
    const parts = raw
      .split(/[,，#\s]+/)
      .map((item) => item.trim().replace(/^#+/, ""))
      .filter(Boolean);
    if (parts.length === 0) return;
    const next = [...tags];
    for (const part of parts) {
      if (!next.includes(part)) next.push(part);
    }
    onChange(next);
    setDraft("");
  }

  return (
    <div className="mt-4">
      <label className="block text-sm">
        태그
        <NewsBadge spot="tags" />
        <input
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              add(draft);
            }
          }}
          placeholder="입력 후 Enter. 쉼표로 여러 개"
          className={inputClass}
        />
      </label>
      <button type="button" className="mt-3 text-xs underline" onClick={() => add(draft)} disabled={!draft.trim()}>
        태그 추가
      </button>
      {tags.length > 0 ? (
        <ul className="mt-3 flex flex-wrap gap-2">
          {tags.map((tag) => (
            <li key={tag} className="flex items-center gap-2 bg-[#f7f7f7] px-2 py-1 text-xs">
              #{tag}
              <button type="button" className="underline" onClick={() => onChange(tags.filter((item) => item !== tag))}>
                삭제
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}


type NewsView = "card" | "detail";

const newsPlaces: Record<string, SpotPlace<NewsView>> = {
  category: { badge: "카드·상세 공통", views: ["card", "detail"] },
  date: { badge: "카드·상세 공통", views: ["card", "detail"] },
  title: { badge: "카드·상세 공통", views: ["card", "detail"] },
  summary: { badge: "카드·상세 공통", views: ["card", "detail"] },
  tags: { badge: "상세 제목 아래", views: ["detail"] },
  image: { badge: "카드 사진·상세 첫 사진", views: ["card", "detail"] },
  body: { badge: "상세 본문", views: ["detail"] },
  facts: { badge: "상세 핵심 안내", views: ["detail"] },
  link: { badge: "핵심 안내 버튼", views: ["detail"] },
  detailImages: { badge: "상세 맨 아래 사진", views: ["detail"] },
};

function NewsBadge({ spot }: { spot: string }) {
  return <SpotBadge label={newsPlaces[spot]?.badge ?? ""} />;
}

function NewsPreview({
  post,
  spot,
  view,
  device,
  onPick,
  onView,
  onDevice,
}: {
  post: FeedPost;
  spot: string | null;
  view: NewsView;
  device: KitDevice;
  onPick: (spot: string) => void;
  onView: (view: NewsView) => void;
  onDevice: (device: KitDevice) => void;
}) {
  return (
    <PreviewShell
      title="소식 미리보기"
      tabs={[
        { id: "card", label: "1 목록 카드" },
        { id: "detail", label: "2 상세" },
      ]}
      view={view}
      device={device}
      spot={spot}
      onView={onView}
      onDevice={onDevice}
    >
      {view === "card" ? (
        <NewsCardView post={post} spot={spot} onPick={onPick} />
      ) : (
        <NewsDetailView post={post} spot={spot} onPick={onPick} />
      )}
    </PreviewShell>
  );
}

function NewsCardView({ post, spot, onPick }: { post: FeedPost; spot: string | null; onPick: (spot: string) => void }) {
  return (
    <div className="p-4">
      <p className="text-[10px] tracking-[0.16em] text-[#8a8a8a]">소식 페이지 카드</p>
      <div className="mt-3 flex flex-col rounded-[22px] bg-[#f5f5f7] px-5 pb-6 pt-6 text-center">
        <Hot spot="category" mark="카드 분류" active={spot} onPick={onPick}>
          <p className="text-xs text-[#6e6e73]">{post.category}</p>
        </Hot>
        <Hot spot="title" mark="카드 제목" active={spot} onPick={onPick} className="mt-2">
          <p className="line-clamp-2 min-h-[3.25rem] text-xl font-medium leading-snug">{post.title || <Empty>제목</Empty>}</p>
        </Hot>
        <Hot spot="date" mark="카드 날짜" active={spot} onPick={onPick} className="mt-2">
          <p className="line-clamp-1 min-h-[1.25rem] text-sm text-[#6e6e73]">{post.date || <Empty>날짜</Empty>}</p>
        </Hot>
        <Hot spot="image" mark="카드 사진" active={spot} onPick={onPick} className="mt-6">
          <div className="relative aspect-video overflow-hidden bg-[#ececf0]">
            {post.image ? (
              <AssetView src={post.image} alt="" className="absolute inset-0 h-full w-full object-cover object-center" />
            ) : (
              <p className="absolute inset-0 flex items-center justify-center text-xs text-[#b5b5b5]">목록 썸네일 · 16:9</p>
            )}
          </div>
        </Hot>
        <Hot spot="summary" mark="카드 요약" active={spot} onPick={onPick} className="mt-4">
          <p className="line-clamp-2 min-h-[3rem] text-sm leading-6 text-[#6e6e73]">{post.summary || <Empty>요약</Empty>}</p>
        </Hot>
        <span className="mt-6 flex justify-center">
          <span className={primaryButtonClass}>더 알아보기</span>
        </span>
      </div>
    </div>
  );
}

function NewsDetailView({ post, spot, onPick }: { post: FeedPost; spot: string | null; onPick: (spot: string) => void }) {
  const images = (post.detailImages ?? []).filter((src) => src && src !== post.image && src !== post.backgroundImage);
  const facts = (post.facts ?? []).filter((item) => item.label.trim() || item.value.trim());
  const tags = (post.tags ?? []).map((tag) => tag.replace(/^#+/, "").trim()).filter(Boolean);
  const paragraphs = post.body.map((line) => line.trim()).filter(Boolean);
  const hasLink = Boolean(post.link?.label.trim() && post.link.href.trim());
  return (
    <article className="p-4">
      <p className="text-[10px] tracking-[0.16em] text-[#8a8a8a]">소식 상세</p>
      <p className="btn-secondary mt-4 w-fit">소식 목록</p>
      <div className="mt-4 flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <Hot spot="title" mark="상세 제목" active={spot} onPick={onPick}>
          <h2 className="text-2xl font-medium leading-tight">{post.title || <Empty>제목</Empty>}</h2>
        </Hot>
        <Hot spot="category" mark="상세 분류" active={spot} onPick={onPick}>
          <p className="text-sm text-[#6e6e73]">{post.category}</p>
        </Hot>
      </div>
      <Hot spot="date" mark="상세 날짜" active={spot} onPick={onPick} className="mt-2">
        <p className="text-sm text-[#6e6e73]">{post.date || <Empty>날짜</Empty>}</p>
      </Hot>
      <Hot spot="summary" mark="상세 요약" active={spot} onPick={onPick} className="mt-3">
        <p className="text-sm leading-6 text-[#6e6e73]">{post.summary || <Empty>요약</Empty>}</p>
      </Hot>
      <Hot spot="tags" mark="태그" active={spot} onPick={onPick} className="mt-3">
        <p className="text-sm text-[#6e6e73]">{tags.length > 0 ? tags.map((tag) => `#${tag}`).join("  ") : <Empty>#태그</Empty>}</p>
      </Hot>
      <div className="mt-6 space-y-3">
        <Hot spot="image" mark="상세 첫 사진" active={spot} onPick={onPick}>
          {post.image ? (
            <div className="overflow-hidden rounded-[22px] bg-[#f5f5f7] p-3">
              <AssetView src={post.image} alt="" className="detail-photo block h-auto w-full" />
            </div>
          ) : (
            <p className="rounded-[22px] border border-dashed border-[#d5d5d5] p-4 text-center text-xs text-[#b5b5b5]">목록 썸네일이 여기에 잘리지 않고 나옵니다</p>
          )}
        </Hot>
        <Hot spot="body" mark="본문" active={spot} onPick={onPick}>
          <div className="space-y-3 rounded-[22px] bg-[#f5f5f7] p-4 text-sm leading-7">
            {paragraphs.length > 0 ? paragraphs.map((line, index) => <p key={`${line}-${index}`}>{line}</p>) : <Empty>본문</Empty>}
          </div>
        </Hot>
        <div className="space-y-3 rounded-[22px] bg-[#f5f5f7] p-4">
          <Hot spot="facts" mark="핵심 안내" active={spot} onPick={onPick}>
            {facts.length > 0 ? (
              <dl>
                {facts.map((item) => (
                  <div key={item.id} className="border-b border-[#e5e5ea] py-2 text-sm last:border-b-0">
                    <dt className="text-xs text-[#6e6e73]">{item.label || "항목"}</dt>
                    <dd className="whitespace-pre-line">{item.value || "내용"}</dd>
                  </div>
                ))}
              </dl>
            ) : (
              <p className="text-xs text-[#b5b5b5]">핵심 안내 · 일정, 장소처럼 항목과 내용</p>
            )}
          </Hot>
          <Hot spot="link" mark="바로가기 버튼" active={spot} onPick={onPick}>
            {hasLink ? (
              <p className="inline-block bg-[#111111] px-4 py-2 text-xs text-white">{post.link?.label}</p>
            ) : (
              <p className="inline-block border border-dashed border-[#d5d5d5] px-4 py-2 text-xs text-[#b5b5b5]">바로가기 버튼</p>
            )}
          </Hot>
        </div>
        <Hot spot="detailImages" mark="상세 사진" active={spot} onPick={onPick} className="space-y-3">
          {images.length > 0 ? (
            images.map((src, index) => (
              <div key={`${src}-${index}`} className="overflow-hidden rounded-[22px] bg-[#f5f5f7] p-3">
                <AssetView src={src} alt="" className="detail-photo block h-auto w-full" />
              </div>
            ))
          ) : (
            <p className="rounded-[22px] border border-dashed border-[#d5d5d5] p-4 text-center text-xs text-[#b5b5b5]">상세 본문 이미지가 맨 아래에 차례로 나옵니다</p>
          )}
        </Hot>
      </div>
      <p className="mt-4 text-[11px] leading-5 text-[#8a8a8a]">점선 칸은 비어 있을 때만 보이는 자리 표시이고, 방문자 화면에는 나오지 않습니다.</p>
    </article>
  );
}