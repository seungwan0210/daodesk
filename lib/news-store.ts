import { newsPosts } from "@/data/news";
import { noteLocalWrite } from "@/lib/cloud-publish";
import { createId } from "@/lib/runtime";
import { formatDateLabel } from "@/lib/format";
import type { NewsCategory, NewsFact, NewsLink, NewsPost } from "@/types";

const STORAGE_KEY = "darts-portal-news";

/** 관리자에서 소식을 등록하면 소식 화면이 이 이벤트로 다시 읽습니다. */
export const NEWS_EVENT = "darts-portal-news";

export type FeedPost = NewsPost & { custom: boolean };

export function loadCustomNews(): NewsPost[] {
  if (typeof window === "undefined") return [];

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isNewsPost).map(normalizeNews);
  } catch {
    return [];
  }
}

export function loadNewsFeed(): FeedPost[] {
  return [
    ...loadCustomNews().map((post) => ({ ...post, custom: true })),
    ...newsPosts.map((post) => ({ ...post, custom: false })),
  ];
}

export function addCustomNews(input: {
  category: NewsCategory;
  title: string;
  summary: string;
  body: string[];
  image?: string;
  detailImages?: string[];
  facts?: NewsFact[];
  link?: NewsLink;
}): NewsPost {
  const post: NewsPost = {
    ...input,
    id: createId(),
    date: formatDateLabel(),
  };
  commit([post, ...loadCustomNews()]);
  return post;
}

/** 저장을 누른 뒤에만 소식 목록에 올립니다. 같은 아이디가 있으면 그 글을 고칩니다. */
export function upsertCustomNews(post: NewsPost) {
  const current = loadCustomNews();
  const exists = current.some((item) => item.id === post.id);
  return commit(exists ? current.map((item) => (item.id === post.id ? { ...post, id: post.id } : item)) : [post, ...current]);
}

export function updateCustomNews(id: string, patch: Partial<NewsPost>) {
  return commit(loadCustomNews().map((post) => (post.id === id ? { ...post, ...patch, id: post.id } : post)));
}

export function deleteCustomNews(id: string): NewsPost[] {
  return commit(loadCustomNews().filter((post) => post.id !== id));
}

function commit(posts: NewsPost[]) {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(posts));
  noteLocalWrite(STORAGE_KEY);
  window.dispatchEvent(new Event(NEWS_EVENT));
  return posts;
}

function normalizeNews(post: NewsPost): NewsPost {
  return {
    ...post,
    detailImages: Array.isArray(post.detailImages)
      ? post.detailImages.filter((item) => typeof item === "string" && item.trim()).map((item) => item.trim())
      : [],
    facts: Array.isArray(post.facts)
      ? post.facts.flatMap((item) => {
          if (!item || typeof item.label !== "string") return [];
          const label = item.label.trim();
          const value = typeof item.value === "string" ? item.value.trim() : "";
          if (!label && !value) return [];
          return [{ id: item.id || createId(), label, value }];
        })
      : [],
    tags: Array.isArray(post.tags)
      ? post.tags
          .filter((item) => typeof item === "string")
          .map((item) => item.trim().replace(/^#+/, ""))
          .filter(Boolean)
      : [],
    backgroundImage: typeof post.backgroundImage === "string" ? post.backgroundImage.trim() : "",
    link:
      post.link && typeof post.link.label === "string" && typeof post.link.href === "string"
        ? { label: post.link.label.trim(), href: post.link.href.trim() }
        : undefined,
  };
}

function isNewsPost(value: unknown): value is NewsPost {
  if (!value || typeof value !== "object") return false;
  const post = value as Partial<NewsPost>;
  return (
    typeof post.id === "string" &&
    (post.category === "공지" || post.category === "소식") &&
    typeof post.title === "string" &&
    typeof post.date === "string" &&
    typeof post.summary === "string" &&
    Array.isArray(post.body)
  );
}
