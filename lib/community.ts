import { noteLocalWrite } from "@/lib/cloud-publish";
import { createId, sha256Hex } from "@/lib/runtime";

export const COMMUNITY_EVENT = "darts-portal-community";

const STORAGE_KEY = "darts-portal-community";
const COUNTS_KEY = "darts-portal-community-likes";
const VOTES_KEY = "darts-portal-community-votes";

export const boardCategories = ["잡담", "대회후기", "장비/세팅", "질문"] as const;
export type BoardCategory = (typeof boardCategories)[number];

export type CommunityPost = {
  id: string;
  title: string;
  author: string;
  body: string;
  createdAt: string;
  passwordHash: string;
  /** 없는 예전 글은 화면에서 잡담으로 봅니다. */
  category?: BoardCategory;
};

export type CommunityComment = {
  id: string;
  postId: string;
  author: string;
  body: string;
  createdAt: string;
};

const COMMENTS_KEY = "darts-portal-community-comments";

export function loadCommunity(): CommunityPost[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isPost).map((post) => ({
      ...post,
      category: isBoardCategory(post.category) ? post.category : undefined,
    }));
  } catch {
    return [];
  }
}

export async function addCommunityPost(input: {
  title: string;
  author: string;
  body: string;
  password: string;
  category: BoardCategory;
}) {
  const post: CommunityPost = {
    id: createId(),
    title: input.title.trim(),
    author: input.author.trim(),
    body: input.body.trim(),
    createdAt: new Date().toISOString(),
    passwordHash: await hashPassword(input.password),
    category: input.category,
  };
  commit([post, ...loadCommunity()]);
  return post;
}

export async function deleteCommunityWithPassword(id: string, password: string) {
  const posts = loadCommunity();
  const target = posts.find((item) => item.id === id);
  if (!target) return false;
  const hash = await hashPassword(password);
  if (hash !== target.passwordHash) return false;
  clearLike(id);
  clearComments(id);
  commit(posts.filter((item) => item.id !== id));
  return true;
}

export function deleteCommunityPost(id: string) {
  clearLike(id);
  clearComments(id);
  commit(loadCommunity().filter((item) => item.id !== id));
}

export function updateCommunityPost(
  id: string,
  patch: { title: string; author: string; body: string; category: BoardCategory },
) {
  commit(
    loadCommunity().map((item) =>
      item.id === id
        ? {
            ...item,
            title: patch.title.trim(),
            author: patch.author.trim(),
            body: patch.body.trim(),
            category: patch.category,
          }
        : item,
    ),
  );
}

export function loadLikeCounts(): Record<string, number> {
  return readRecord(COUNTS_KEY);
}

export function loadVotedIds(): string[] {
  return readList(VOTES_KEY);
}

/** 이 브라우저에서 한 게시글은 한 번만 추천됩니다. 다시 누르면 추천을 거둡니다. */
export function toggleLike(id: string) {
  const voted = new Set(loadVotedIds());
  const counts = loadLikeCounts();
  const current = counts[id] ?? 0;
  if (voted.has(id)) {
    voted.delete(id);
    counts[id] = Math.max(0, current - 1);
  } else {
    voted.add(id);
    counts[id] = current + 1;
  }
  window.localStorage.setItem(COUNTS_KEY, JSON.stringify(counts));
  noteLocalWrite(COUNTS_KEY);
  window.localStorage.setItem(VOTES_KEY, JSON.stringify([...voted]));
  window.dispatchEvent(new Event(COMMUNITY_EVENT));
  return { counts, voted: [...voted] };
}

export function loadComments(postId?: string): CommunityComment[] {
  const all = readComments();
  return postId ? all.filter((item) => item.postId === postId) : all;
}

export function commentCounts(): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const item of readComments()) counts[item.postId] = (counts[item.postId] ?? 0) + 1;
  return counts;
}

export function addComment(input: { postId: string; author: string; body: string }) {
  const author = input.author.trim();
  const body = input.body.trim();
  if (!author || !body) return null;
  const next: CommunityComment = {
    id: createId(),
    postId: input.postId,
    author,
    body,
    createdAt: new Date().toISOString(),
  };
  window.localStorage.setItem(COMMENTS_KEY, JSON.stringify([next, ...readComments()]));
  noteLocalWrite(COMMENTS_KEY);
  window.dispatchEvent(new Event(COMMUNITY_EVENT));
  return next;
}

export function isBoardCategory(value: unknown): value is BoardCategory {
  return boardCategories.includes(value as BoardCategory);
}

export async function hashPassword(password: string) {
  return sha256Hex(password);
}

function clearLike(id: string) {
  const counts = loadLikeCounts();
  delete counts[id];
  const voted = loadVotedIds().filter((item) => item !== id);
  window.localStorage.setItem(COUNTS_KEY, JSON.stringify(counts));
  noteLocalWrite(COUNTS_KEY);
  window.localStorage.setItem(VOTES_KEY, JSON.stringify(voted));
}

function clearComments(postId: string) {
  window.localStorage.setItem(
    COMMENTS_KEY,
    JSON.stringify(readComments().filter((item) => item.postId !== postId)),
  );
  noteLocalWrite(COMMENTS_KEY);
}

function readComments(): CommunityComment[] {
  if (typeof window === "undefined") return [];
  try {
    const parsed: unknown = JSON.parse(window.localStorage.getItem(COMMENTS_KEY) ?? "");
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isComment);
  } catch {
    return [];
  }
}

function isComment(value: unknown): value is CommunityComment {
  if (!value || typeof value !== "object") return false;
  const item = value as Partial<CommunityComment>;
  return (
    typeof item.id === "string" &&
    typeof item.postId === "string" &&
    typeof item.author === "string" &&
    typeof item.body === "string" &&
    typeof item.createdAt === "string"
  );
}

function readRecord(key: string): Record<string, number> {
  if (typeof window === "undefined") return {};
  try {
    const parsed: unknown = JSON.parse(window.localStorage.getItem(key) ?? "");
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {};
    return Object.fromEntries(
      Object.entries(parsed).filter((entry) => typeof entry[1] === "number" && entry[1] >= 0),
    );
  } catch {
    return {};
  }
}

function readList(key: string) {
  if (typeof window === "undefined") return [];
  try {
    const parsed: unknown = JSON.parse(window.localStorage.getItem(key) ?? "");
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item): item is string => typeof item === "string");
  } catch {
    return [];
  }
}

function commit(posts: CommunityPost[]) {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(posts));
  noteLocalWrite(STORAGE_KEY);
  window.dispatchEvent(new Event(COMMUNITY_EVENT));
}

function isPost(value: unknown): value is CommunityPost {
  if (!value || typeof value !== "object") return false;
  const post = value as Partial<CommunityPost>;
  return (
    typeof post.id === "string" &&
    typeof post.title === "string" &&
    typeof post.author === "string" &&
    typeof post.body === "string" &&
    typeof post.createdAt === "string" &&
    typeof post.passwordHash === "string"
  );
}
