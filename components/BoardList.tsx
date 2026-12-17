"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import { FadeUp } from "@/components/FadeUp";
import { ghostButtonClass, inputClass, primaryButtonClass } from "@/components/formStyles";
import { useLocale } from "@/components/useLocale";
import { useNotice } from "@/components/useNotice";
import { catalogBoard } from "@/lib/catalog";
import {
  COMMUNITY_EVENT,
  addComment,
  addCommunityPost,
  boardCategories,
  commentCounts,
  deleteCommunityWithPassword,
  isBoardCategory,
  loadComments,
  loadCommunity,
  loadLikeCounts,
  loadVotedIds,
  toggleLike,
  type BoardCategory,
  type CommunityComment,
  type CommunityPost,
} from "@/lib/community";

type FeedFilter = "전체" | BoardCategory;

type FeedItem = {
  id: string;
  title: string;
  author: string;
  preview: string;
  body: string;
  dateLabel: string;
  time: number;
  category: BoardCategory;
  user?: CommunityPost;
};

const filters: FeedFilter[] = ["전체", ...boardCategories];

export function BoardList() {
  const { locale, t } = useLocale();
  const { notify, node } = useNotice();
  const [posts, setPosts] = useState<CommunityPost[]>([]);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [comments, setComments] = useState<Record<string, number>>({});
  const [voted, setVoted] = useState<string[]>([]);
  const [tab, setTab] = useState<"new" | "popular">("new");
  const [filter, setFilter] = useState<FeedFilter>("전체");
  const [title, setTitle] = useState("");
  const [author, setAuthor] = useState("");
  const [body, setBody] = useState("");
  const [password, setPassword] = useState("");
  const [category, setCategory] = useState<BoardCategory>("잡담");
  const [writing, setWriting] = useState(false);
  const [message, setMessage] = useState("");
  const samples = catalogBoard(locale);

  useEffect(() => {
    const sync = () => {
      setPosts(loadCommunity());
      setCounts(loadLikeCounts());
      setComments(commentCounts());
      setVoted(loadVotedIds());
    };
    sync();
    window.addEventListener(COMMUNITY_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(COMMUNITY_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  const feed = useMemo(() => {
    const written: FeedItem[] = posts.map((post) => ({
      id: post.id,
      title: post.title,
      author: post.author,
      preview: post.body,
      body: post.body,
      dateLabel: new Date(post.createdAt).toLocaleDateString(locale),
      time: Date.parse(post.createdAt) || 0,
      category: isBoardCategory(post.category) ? post.category : "잡담",
      user: post,
    }));
    const seeded: FeedItem[] = samples.map((post) => ({
      id: post.id,
      title: post.title,
      author: post.author,
      preview: post.excerpt,
      body: post.body,
      dateLabel: post.date,
      time: sampleTime(post.date),
      category: post.category,
    }));
    const items = [...written, ...seeded].filter((item) => filter === "전체" || item.category === filter);
    if (tab === "popular") {
      return [...items].sort((a, b) => (counts[b.id] ?? 0) - (counts[a.id] ?? 0) || b.time - a.time);
    }
    return [...items].sort((a, b) => b.time - a.time);
  }, [counts, filter, posts, samples, tab]);

  const bestId = tab === "popular" && (counts[feed[0]?.id ?? ""] ?? 0) > 0 ? feed[0]?.id : "";

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!title.trim() || !author.trim() || !body.trim() || password.length < 4) {
      setMessage(t.board.needFields);
      return;
    }
    await addCommunityPost({ title, author, body, password, category });
    setTitle("");
    setAuthor("");
    setBody("");
    setPassword("");
    setMessage("");
    setWriting(false);
    setTab("new");
    setFilter("전체");
    notify(t.board.registered);
  }

  return (
    <FadeUp className="py-8 sm:py-14">
      <div className="flex items-end justify-between gap-6">
        <h1 className="text-4xl font-medium tracking-tight">{t.nav.board}</h1>
        <button type="button" onClick={() => setWriting((value) => !value)} className={ghostButtonClass}>
          {writing ? t.board.close : t.board.write}
        </button>
      </div>
      {writing ? (
        <form onSubmit={onSubmit} className="mt-10 max-w-xl space-y-2">
          <label className="block text-sm">
            {t.board.category}
            <select
              value={category}
              onChange={(event) => setCategory(event.target.value as BoardCategory)}
              className={inputClass}
            >
              {boardCategories.map((item) => (
                <option key={item} value={item}>
                  {topicLabel(item, t.board)}
                </option>
              ))}
            </select>
          </label>
          <label className="block text-sm">
            {t.board.title}
            <input value={title} onChange={(event) => setTitle(event.target.value)} className={inputClass} />
          </label>
          <label className="block text-sm">
            {t.board.name}
            <input value={author} onChange={(event) => setAuthor(event.target.value)} className={inputClass} />
          </label>
          <label className="block text-sm">
            {t.board.body}
            <textarea value={body} onChange={(event) => setBody(event.target.value)} rows={5} className={inputClass} />
          </label>
          <label className="block text-sm">
            {t.board.password}
            <input
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className={inputClass}
            />
          </label>
          {message ? <p className="pt-3 text-sm">{message}</p> : null}
          <button type="submit" className={`mt-4 ${primaryButtonClass}`}>
            {t.board.submit}
          </button>
        </form>
      ) : null}

      <div className="mt-12 flex gap-6 text-sm">
        <button type="button" onClick={() => setTab("new")} className="text-hit" aria-pressed={tab === "new"}>
          {t.board.fresh}
        </button>
        <button
          type="button"
          onClick={() => setTab("popular")}
          className="text-hit"
          aria-pressed={tab === "popular"}
        >
          {t.board.popular}
        </button>
      </div>
      <div className="mt-5 flex flex-wrap gap-x-5 gap-y-2 text-xs tracking-[0.12em]">
        {filters.map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => setFilter(item)}
            className="text-hit"
            aria-pressed={filter === item}
          >
            {topicLabel(item, t.board)}
          </button>
        ))}
      </div>

      {feed.length === 0 ? <p className="mt-12 text-sm text-[#8a8a8a]">{t.board.empty}</p> : null}
      <ul className="mt-4">
        {feed.map((item) => (
          <FeedPost
            key={item.id}
            item={item}
            best={item.id === bestId}
            likes={counts[item.id] ?? 0}
            commentCount={comments[item.id] ?? 0}
            voted={voted.includes(item.id)}
            onLike={() => {
              const next = !voted.includes(item.id);
              toggleLike(item.id);
              notify(next ? t.board.likedNotice : t.board.unlikedNotice);
            }}
            onComment={() => notify(t.board.commented)}
            onDelete={(ok) => notify(ok ? t.board.deleted : t.board.wrongPassword)}
          />
        ))}
      </ul>
      {node}
    </FadeUp>
  );
}

function topicLabel(item: FeedFilter, board: { all: string; chat: string; review: string; gear: string; question: string }) {
  if (item === "전체") return board.all;
  if (item === "잡담") return board.chat;
  if (item === "대회후기") return board.review;
  if (item === "장비/세팅") return board.gear;
  return board.question;
}

function FeedPost({
  item,
  best,
  likes,
  commentCount,
  voted,
  onLike,
  onComment,
  onDelete,
}: {
  item: FeedItem;
  best: boolean;
  likes: number;
  commentCount: number;
  voted: boolean;
  onLike: () => void;
  onComment: () => void;
  onDelete: (ok: boolean) => void;
}) {
  const { t } = useLocale();
  const [thread, setThread] = useState(false);
  const [open, setOpen] = useState(false);
  const preview = item.body.replace(/\s+/g, " ").trim();

  return (
    <li className={`row-lift border-t border-[#eaeaea] ${best ? "bg-[#f7f7f7] px-4 py-4" : "py-4"}`}>
      <div className="flex items-baseline justify-between gap-4">
        <p className="text-[11px] tracking-[0.16em] text-[#8a8a8a]">{best ? `${t.board.best} · ${topicLabel(item.category, t.board)}` : topicLabel(item.category, t.board)}</p>
        <time className="text-xs text-[#8a8a8a]">{item.dateLabel}</time>
      </div>
      <h2 className="mt-1 text-base font-medium tracking-tight">
        <button type="button" className="text-hit text-left" aria-expanded={open} onClick={() => setOpen((value) => !value)}>
          {item.title}
        </button>
      </h2>
      <p className="mt-1 text-xs text-[#8a8a8a]">{item.author}</p>
      {open ? (
        <p className="mt-3 max-w-2xl whitespace-pre-wrap text-sm leading-6">{item.body}</p>
      ) : (
        <p className="mt-2 max-w-2xl truncate text-sm text-[#6d6d6d]">{preview}</p>
      )}
      <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs tracking-[0.12em]">
        <button type="button" onClick={() => setOpen((value) => !value)} className="text-hit" aria-expanded={open}>
          {open ? t.labels.collapse : t.labels.expand}
        </button>
        <button type="button" onClick={() => setThread((value) => !value)} className="text-hit" aria-expanded={thread}>
          {t.board.comments.replace("{n}", String(commentCount))}
        </button>
        <button
          type="button"
          onClick={onLike}
          className="text-hit"
          aria-pressed={voted}
        >
          {voted ? t.board.liked : t.board.like} {likes}
        </button>
        {item.user ? <DeleteBox post={item.user} onDone={onDelete} /> : null}
      </div>
      {thread ? <CommentThread postId={item.id} onComment={onComment} /> : null}
    </li>
  );
}

function CommentThread({ postId, onComment }: { postId: string; onComment: () => void }) {
  const { t } = useLocale();
  const [items, setItems] = useState<CommunityComment[]>([]);
  const [author, setAuthor] = useState("");
  const [body, setBody] = useState("");

  useEffect(() => {
    const sync = () => setItems(loadComments(postId));
    sync();
    window.addEventListener(COMMUNITY_EVENT, sync);
    return () => window.removeEventListener(COMMUNITY_EVENT, sync);
  }, [postId]);

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const saved = addComment({ postId, author, body });
    if (!saved) return;
    setAuthor("");
    setBody("");
    onComment();
  }

  return (
    <div className="mt-4 max-w-2xl">
      <ul>
        {items.map((item) => (
          <li key={item.id} className="border-t border-[#eaeaea] py-3">
            <p className="text-xs text-[#8a8a8a]">{item.author}</p>
            <p className="mt-1 text-sm leading-6">{item.body}</p>
          </li>
        ))}
      </ul>
      <form onSubmit={onSubmit} className="mt-2 border-t border-[#eaeaea] pt-4">
        <div className="grid gap-3 sm:grid-cols-[8rem_minmax(0,1fr)_auto] sm:items-end">
          <input
            value={author}
            onChange={(event) => setAuthor(event.target.value)}
            placeholder={t.board.commentName}
            className="border-b border-[#eaeaea] py-2 text-base outline-none focus:border-[#111111]"
          />
          <input
            value={body}
            onChange={(event) => setBody(event.target.value)}
            placeholder={t.board.commentBody}
            className="border-b border-[#eaeaea] py-2 text-base outline-none focus:border-[#111111]"
          />
          <button type="submit" className="text-xs tracking-[0.14em] underline">
            {t.board.leave}
          </button>
        </div>
      </form>
    </div>
  );
}

function DeleteBox({ post, onDone }: { post: CommunityPost; onDone: (ok: boolean) => void }) {
  const { t } = useLocale();
  const [password, setPassword] = useState("");

  async function onDelete() {
    const ok = await deleteCommunityWithPassword(post.id, password);
    onDone(ok);
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      <input
        type="password"
        value={password}
        onChange={(event) => setPassword(event.target.value)}
        placeholder={t.board.password}
        aria-label={t.board.deletePassword}
        className="w-28 border-b border-[#eaeaea] py-1 text-base outline-none"
      />
      <button type="button" onClick={onDelete} className="text-hit">
        {t.board.delete}
      </button>
    </div>
  );
}

function sampleTime(date: string) {
  const matched = date.match(/(\d{4})\.\s*(\d{1,2})\.\s*(\d{1,2})/);
  if (!matched) return 0;
  return new Date(Number(matched[1]), Number(matched[2]) - 1, Number(matched[3])).getTime();
}
