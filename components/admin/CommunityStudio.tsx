"use client";

import { useEffect, useState } from "react";
import { AssetView } from "@/components/AssetView";
import { ImageField } from "@/components/ImageField";
import { createId } from "@/lib/runtime";
import { inputClass, primaryButtonClass } from "@/components/formStyles";
import { boardPosts } from "@/data/board";
import {
  COMMUNITY_EVENT,
  boardCategories,
  deleteCommunityPost,
  isBoardCategory,
  loadCommunity,
  updateCommunityPost,
  type BoardCategory,
  type CommunityPost,
} from "@/lib/community";
import { deleteAsset } from "@/lib/media-store";
import {
  createDefaultSettings,
  loadSiteSettings,
  saveSiteSettings,
  type ExternalLink,
  type LinkIcon,
} from "@/lib/site-settings";

const icons: LinkIcon[] = ["soop", "youtube", "instagram", "link"];
const panes = [
  ["posts", "글"],
  ["links", "외부 링크"],
] as const;

type Pane = (typeof panes)[number][0];

export function CommunityStudio() {
  const [posts, setPosts] = useState<CommunityPost[]>([]);
  const [links, setLinks] = useState<ExternalLink[]>(createDefaultSettings().links);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [pane, setPane] = useState<Pane>("posts");
  const [editing, setEditing] = useState<CommunityPost | null>(null);
  const [pendingDelete, setPendingDelete] = useState<string | null>(null);

  useEffect(() => {
    const syncPosts = () => setPosts(loadCommunity());
    syncPosts();
    const settings = loadSiteSettings();
    setLinks(settings.links);
    window.addEventListener(COMMUNITY_EVENT, syncPosts);
    window.addEventListener("storage", syncPosts);
    return () => {
      window.removeEventListener(COMMUNITY_EVENT, syncPosts);
      window.removeEventListener("storage", syncPosts);
    };
  }, []);

  function saveLinks() {
    const next = links.filter((item) => item.label.trim() || item.href.trim());
    const invalid = next.find((item) => !item.label.trim() || !/^https?:\/\//i.test(item.href.trim()));
    if (invalid) {
      setError("이름과 http로 시작하는 주소가 필요합니다.");
      setMessage("");
      return;
    }
    saveSiteSettings({
      links: next.map((item) => ({ ...item, label: item.label.trim(), href: item.href.trim() })),
    });
    setLinks(loadSiteSettings().links);
    setError("");
    setMessage("외부 링크를 저장했습니다.");
  }

  function choose(next: Pane) {
    setPane(next);
    setEditing(null);
    setMessage("");
    setError("");
  }

  function savePost() {
    if (!editing) return;
    if (!editing.title.trim() || !editing.author.trim() || !editing.body.trim()) {
      setError("제목, 작성자, 본문이 필요합니다.");
      setMessage("");
      return;
    }
    const category: BoardCategory = isBoardCategory(editing.category) ? editing.category : "잡담";
    updateCommunityPost(editing.id, {
      title: editing.title,
      author: editing.author,
      body: editing.body,
      category,
    });
    setEditing(loadCommunity().find((item) => item.id === editing.id) ?? null);
    setError("");
    setMessage("글을 저장했습니다.");
  }

  return (
    <div>
      <div className="flex flex-wrap gap-2" role="tablist" aria-label="커뮤니티 편집">
        {panes.map(([id, label]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={pane === id}
            onClick={() => choose(id)}
            className={
              pane === id
                ? "bg-[#111111] px-3 py-2 text-sm text-white"
                : "border border-[#111111] px-3 py-2 text-sm"
            }
          >
            {label}
          </button>
        ))}
      </div>
      {error ? <p className="mt-4 text-sm">{error}</p> : null}
      {message ? <p className="mt-4 text-sm">{message}</p> : null}

      {pane === "posts" ? (
        editing ? (
          <div className="mt-6 lg:grid lg:grid-cols-[minmax(0,0.92fr)_minmax(0,1.08fr)] lg:items-start lg:gap-8">
            <section>
              <button type="button" className="border border-[#111111] px-3 py-2 text-xs tracking-[0.12em]" onClick={() => setEditing(null)}>
                ← 글 목록
              </button>
              <label className="mt-6 block text-sm">
                말머리
                <select
                  value={isBoardCategory(editing.category) ? editing.category : "잡담"}
                  onChange={(event) =>
                    setEditing({ ...editing, category: isBoardCategory(event.target.value) ? event.target.value : "잡담" })
                  }
                  className={inputClass}
                >
                  {boardCategories.map((category) => (
                    <option key={category} value={category}>
                      {category}
                    </option>
                  ))}
                </select>
              </label>
              <label className="mt-4 block text-sm">
                제목
                <input value={editing.title} onChange={(event) => setEditing({ ...editing, title: event.target.value })} className={inputClass} />
              </label>
              <label className="mt-4 block text-sm">
                작성자
                <input value={editing.author} onChange={(event) => setEditing({ ...editing, author: event.target.value })} className={inputClass} />
              </label>
              <label className="mt-4 block text-sm">
                본문
                <textarea value={editing.body} onChange={(event) => setEditing({ ...editing, body: event.target.value })} rows={8} className={inputClass} />
              </label>
              <div className="mt-6 flex gap-4">
                <button type="button" className={primaryButtonClass} onClick={savePost}>
                  저장
                </button>
                <button
                  type="button"
                  className="text-xs underline"
                  onClick={() => {
                    deleteCommunityPost(editing.id);
                    setEditing(null);
                    setMessage("삭제했습니다.");
                  }}
                >
                  삭제
                </button>
              </div>
            </section>
            <PostPreview post={editing} />
          </div>
        ) : (
          <>
          <p className="mt-6 text-sm text-[#8a8a8a]">방문자 화면 전체 {boardPosts.length + posts.length}. 번호는 첫 글이 1이고, 새 글은 다음 번호입니다.</p>
          <ul className="mt-4 border-t border-[#eaeaea]">
            {posts.length === 0 ? <li className="py-4 text-sm text-[#8a8a8a]">이 브라우저에서 쓴 글이 없습니다.</li> : null}
            {posts.map((post) => (
              <li key={post.id} className="flex flex-wrap items-center gap-3 border-b border-[#eaeaea] py-4 text-sm">
                <span className="w-8 tabular-nums text-[#8a8a8a]">{postNumber(posts, post.id)}.</span>
                <span className="border border-[#111111] px-1.5 py-0.5 text-[11px]">{post.category ?? "잡담"}</span>
                <button type="button" className="min-w-0 flex-1 truncate text-left font-medium hover:underline" onClick={() => setEditing(post)}>
                  {post.title}
                </button>
                <span className="max-w-24 truncate text-xs text-[#8a8a8a]">{post.author}</span>
                <button type="button" className="border border-[#111111] px-2.5 py-1.5 text-[11px] tracking-[0.08em]" onClick={() => setEditing(post)}>
                  수정
                </button>
                {pendingDelete === post.id ? (
                  <button
                    type="button"
                    className="bg-[#111111] px-2.5 py-1.5 text-[11px] tracking-[0.08em] text-white"
                    onClick={() => {
                      deleteCommunityPost(post.id);
                      setPendingDelete(null);
                      setMessage("삭제했습니다.");
                    }}
                  >
                    정말 삭제
                  </button>
                ) : (
                  <button type="button" className="border border-[#111111] px-2.5 py-1.5 text-[11px] tracking-[0.08em]" onClick={() => setPendingDelete(post.id)}>
                    삭제
                  </button>
                )}
              </li>
            ))}
          </ul>
          </>
        )
      ) : null}

      {pane === "links" ? (
        <div className="mt-6 lg:grid lg:grid-cols-[minmax(0,0.92fr)_minmax(0,1.08fr)] lg:items-start lg:gap-8">
          <section>
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-medium">외부 링크</h2>
              <button
                type="button"
                className="text-xs tracking-[0.14em] underline"
                onClick={() => setLinks([...links, { id: createId(), label: "", href: "", icon: "link", iconImage: "", visible: true }])}
              >
                링크 추가
              </button>
            </div>
            <p className="mt-2 text-xs leading-5 text-[#8a8a8a]">
              링크를 추가하면 헤더 오른쪽에 붙습니다. 아이콘 사진은 정사각형 64×64px로 올리면 32×32로 보입니다. 사진을 비우면 아래 기본 아이콘을 씁니다.
            </p>
            <ul className="mt-6 space-y-6">
              {links.map((link) => (
                <li key={link.id} className="border-t border-[#eaeaea] pt-4">
                  <label className="block text-sm">
                    이름
                    <input
                      value={link.label}
                      onChange={(event) => setLinks(links.map((item) => (item.id === link.id ? { ...item, label: event.target.value } : item)))}
                      className={inputClass}
                    />
                  </label>
                  <label className="mt-3 block text-sm">
                    주소
                    <input
                      value={link.href}
                      onChange={(event) => setLinks(links.map((item) => (item.id === link.id ? { ...item, href: event.target.value } : item)))}
                      className={inputClass}
                    />
                  </label>
                  <label className="mt-3 block text-sm">
                    아이콘
                    <select
                      value={link.icon}
                      onChange={(event) =>
                        setLinks(links.map((item) => (item.id === link.id ? { ...item, icon: event.target.value as LinkIcon } : item)))
                      }
                      className={inputClass}
                    >
                      {icons.map((icon) => (
                        <option key={icon} value={icon}>
                          {icon}
                        </option>
                      ))}
                    </select>
                  </label>
                  <ImageField
                    label="아이콘 사진"
                    value={link.iconImage ?? ""}
                    onChange={(iconImage) => setLinks(links.map((item) => (item.id === link.id ? { ...item, iconImage } : item)))}
                    hint="권장 64×64px, 정사각형 1:1. 헤더에서는 약 32×32로 보이고 잘리지 않습니다."
                  />
                  <label className="mt-3 flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={link.visible}
                      onChange={(event) => setLinks(links.map((item) => (item.id === link.id ? { ...item, visible: event.target.checked } : item)))}
                    />
                    헤더에 표시
                  </label>
                  <button
                    type="button"
                    className="mt-3 text-xs underline"
                    onClick={() => {
                      void deleteAsset(link.iconImage ?? "");
                      setLinks(links.filter((item) => item.id !== link.id));
                    }}
                  >
                    삭제
                  </button>
                </li>
              ))}
            </ul>
            <button type="button" className={`mt-6 ${primaryButtonClass}`} onClick={saveLinks}>
              링크 저장
            </button>
          </section>
          <LinkPreview links={links} />
        </div>
      ) : null}
    </div>
  );
}

function postNumber(posts: CommunityPost[], id: string) {
  const items = [
    ...boardPosts.map((post) => ({ id: post.id, time: sampleTime(post.date) })),
    ...posts.map((post) => ({ id: post.id, time: Date.parse(post.createdAt) || 0 })),
  ].sort((a, b) => a.time - b.time || a.id.localeCompare(b.id));
  const found = items.findIndex((item) => item.id === id);
  return found < 0 ? items.length + 1 : found + 1;
}

function sampleTime(date: string) {
  const matched = date.match(/(\d{4})\.\s*(\d{1,2})\.\s*(\d{1,2})/);
  if (!matched) return 0;
  return new Date(Number(matched[1]), Number(matched[2]) - 1, Number(matched[3])).getTime();
}

function PostPreview({ post }: { post: CommunityPost }) {
  return (
    <aside className="border border-[#eaeaea] bg-[#f7f7f7] lg:sticky lg:top-[12.25rem]">
      <div className="border-b border-[#eaeaea] bg-white px-4 py-3">
        <p className="text-sm font-medium">글 미리보기</p>
        <p className="mt-1 text-[11px] leading-5 text-[#8a8a8a]">커뮤니티 목록에 보이는 모습입니다. 비밀번호는 그대로 둡니다.</p>
      </div>
      <article className="bg-white p-4">
        <p className="text-[11px] tracking-[0.16em] text-[#8a8a8a]">{post.category ?? "잡담"}</p>
        <h2 className="mt-1 text-base font-medium">{post.title || "제목"}</h2>
        <p className="mt-1 text-xs text-[#8a8a8a]">{post.author || "작성자"}</p>
        <p className="mt-2 truncate text-sm text-[#6d6d6d]">{post.body.replace(/\s+/g, " ").trim() || "본문"}</p>
        <p className="mt-3 text-xs tracking-[0.12em] underline">본문 보기</p>
      </article>
    </aside>
  );
}

function LinkPreview({ links }: { links: ExternalLink[] }) {
  const visible = links.filter((item) => item.visible && item.label.trim());
  return (
    <aside className="border border-[#eaeaea] bg-[#f7f7f7] lg:sticky lg:top-[12.25rem]">
      <div className="border-b border-[#eaeaea] bg-white px-4 py-3">
        <p className="text-sm font-medium">헤더 미리보기</p>
        <p className="mt-1 text-[11px] leading-5 text-[#8a8a8a]">표시를 켠 링크만 헤더 오른쪽에 붙습니다.</p>
      </div>
      <div className="flex flex-wrap gap-3 bg-white p-4">
        {visible.length === 0 ? <p className="text-sm text-[#8a8a8a]">표시할 링크가 없습니다.</p> : null}
        {visible.map((link) => (
          <span key={link.id} className="inline-flex items-center gap-2 border border-[#111111] px-3 py-2 text-xs">
            {link.iconImage ? <AssetView src={link.iconImage} alt="" className="h-8 w-8 object-contain" /> : <span>{link.icon}</span>}
            {link.label}
          </span>
        ))}
      </div>
    </aside>
  );
}
