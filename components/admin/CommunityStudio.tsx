"use client";

import { useEffect, useState } from "react";
import { AssetView } from "@/components/AssetView";
import { ImageField } from "@/components/ImageField";
import { createId } from "@/lib/runtime";
import { inputClass, primaryButtonClass } from "@/components/formStyles";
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
import { deleteAsset, forgetAssets } from "@/lib/media-store";
import {
  createDefaultSettings,
  loadSiteSettings,
  saveSiteSettings,
  type CommunityGate,
  type ExternalLink,
  type LinkIcon,
} from "@/lib/site-settings";

const icons: LinkIcon[] = ["soop", "youtube", "instagram", "link"];
const panes = [
  ["posts", "글"],
  ["home", "홈 블록"],
  ["links", "외부 링크"],
] as const;

type Pane = (typeof panes)[number][0];

export function CommunityStudio() {
  const [posts, setPosts] = useState<CommunityPost[]>([]);
  const [links, setLinks] = useState<ExternalLink[]>(createDefaultSettings().links);
  const [gate, setGate] = useState<CommunityGate>(createDefaultSettings().communityGate);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [pane, setPane] = useState<Pane>("posts");
  const [editing, setEditing] = useState<CommunityPost | null>(null);

  useEffect(() => {
    const syncPosts = () => setPosts(loadCommunity());
    syncPosts();
    const settings = loadSiteSettings();
    setLinks(settings.links);
    setGate(settings.communityGate);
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

  function saveGate() {
    const href = gate.href.trim();
    const valid = /^\/(?!\/)/.test(href) || /^https?:\/\//i.test(href);
    if (!gate.label.trim() || !gate.title.trim() || !valid) {
      setError("라벨, 제목, 그리고 /로 시작하는 경로나 http 주소가 필요합니다.");
      setMessage("");
      return;
    }
    const images = gate.images.map((item) => item.trim()).filter(Boolean).slice(0, 4);
    const previous = loadSiteSettings().communityGate.images;
    void forgetAssets(previous.filter((src) => src.startsWith("asset:") && !images.includes(src)));
    saveSiteSettings({
      communityGate: { label: gate.label.trim(), title: gate.title.trim(), href, images },
    });
    setGate(loadSiteSettings().communityGate);
    setError("");
    setMessage("홈 커뮤니티 블록을 저장했습니다.");
  }

  async function removeGateImage(index: number) {
    const src = gate.images[index];
    if (src?.startsWith("asset:")) await deleteAsset(src);
    setGate({ ...gate, images: gate.images.filter((_, item) => item !== index) });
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
          <ul className="mt-6 border-t border-[#eaeaea]">
            {posts.length === 0 ? <li className="py-4 text-sm text-[#8a8a8a]">등록된 글이 없습니다.</li> : null}
            {posts.map((post, index) => (
              <li key={post.id} className="flex flex-wrap items-center gap-3 border-b border-[#eaeaea] py-4 text-sm">
                <span className="w-8 tabular-nums text-[#8a8a8a]">{String(index + 1).padStart(2, "0")}</span>
                <span className="border border-[#111111] px-1.5 py-0.5 text-[11px]">{post.category ?? "잡담"}</span>
                <button type="button" className="min-w-0 flex-1 text-left font-medium hover:underline" onClick={() => setEditing(post)}>
                  {post.title}
                </button>
                <span className="text-xs text-[#8a8a8a]">{post.author}</span>
                <button type="button" className="border border-[#111111] px-2.5 py-1.5 text-[11px] tracking-[0.08em]" onClick={() => setEditing(post)}>
                  수정
                </button>
              </li>
            ))}
          </ul>
        )
      ) : null}

      {pane === "home" ? (
        <div className="mt-6 lg:grid lg:grid-cols-[minmax(0,0.92fr)_minmax(0,1.08fr)] lg:items-start lg:gap-8">
          <section>
            <label className="block text-sm">
              라벨
              <input value={gate.label} onChange={(event) => setGate({ ...gate, label: event.target.value })} className={inputClass} />
            </label>
            <label className="mt-4 block text-sm">
              제목
              <input value={gate.title} onChange={(event) => setGate({ ...gate, title: event.target.value })} className={inputClass} />
            </label>
            <label className="mt-4 block text-sm">
              이동 경로
              <input value={gate.href} onChange={(event) => setGate({ ...gate, href: event.target.value })} placeholder="/board" className={inputClass} />
            </label>
            <p className="mt-4 text-xs leading-5 text-[#8a8a8a]">홈 오른쪽 사진 네 칸. 권장 1200×900px, 가로 4:3. 비율이 달라도 칸 안에 전체가 보입니다.</p>
            <div className="mt-6 space-y-6">
              {gate.images.map((src, index) => (
                <div key={index} className="border-t border-[#eaeaea] pt-4">
                  <ImageField
                    label={`오른쪽 이미지 ${index + 1}`}
                    value={src}
                    onChange={(value) =>
                      setGate((current) => ({
                        ...current,
                        images: current.images.map((item, itemIndex) => (itemIndex === index ? value : item)),
                      }))
                    }
                  />
                  <button type="button" className="mt-3 text-xs underline" onClick={() => removeGateImage(index)}>
                    칸 삭제
                  </button>
                </div>
              ))}
            </div>
            {gate.images.length < 4 ? (
              <button type="button" className="mt-4 text-xs tracking-[0.14em] underline" onClick={() => setGate({ ...gate, images: [...gate.images, ""] })}>
                이미지 추가
              </button>
            ) : null}
            <button type="button" className={`mt-6 ${primaryButtonClass}`} onClick={saveGate}>
              블록 저장
            </button>
          </section>
          <GatePreview gate={gate} />
        </div>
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

function GatePreview({ gate }: { gate: CommunityGate }) {
  const tiles = [...gate.images, "", "", "", ""].slice(0, 4);
  return (
    <aside className="border border-[#eaeaea] bg-[#f7f7f7] lg:sticky lg:top-[12.25rem]">
      <div className="border-b border-[#eaeaea] bg-white px-4 py-3">
        <p className="text-sm font-medium">홈 블록 미리보기</p>
        <p className="mt-1 text-[11px] leading-5 text-[#8a8a8a]">홈 화면 커뮤니티 칸입니다. 저장 전에도 바로 반영됩니다.</p>
      </div>
      <article className="bg-white p-4">
        <p className="text-[11px] tracking-[0.16em] text-[#8a8a8a]">{gate.label || "라벨"}</p>
        <h2 className="mt-2 text-2xl font-medium leading-tight">{gate.title || "제목"}</h2>
        <p className="mt-3 inline-block border border-[#111111] px-3 py-2 text-xs">커뮤니티로</p>
        <div className="mt-4 grid grid-cols-2 gap-2">
          {tiles.map((src, index) =>
            src ? (
              <AssetView key={`${src}-${index}`} src={src} alt="" className="aspect-[4/3] w-full bg-[#f7f7f7] object-contain" />
            ) : (
              <div key={index} className="aspect-[4/3] bg-[#f7f7f7]" />
            ),
          )}
        </div>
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
