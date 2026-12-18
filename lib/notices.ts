import { noteLocalWrite } from "@/lib/cloud-publish";

const STORAGE_KEY = "darts-portal-notices";

/** 대회 안내 문구가 바뀌면 신청 창이 이 이벤트로 다시 읽습니다. */
export const NOTICES_EVENT = "darts-portal-notices";

export function loadNotices(): Record<string, string> {
  if (typeof window === "undefined") return {};

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return {};
    }
    return Object.fromEntries(
      Object.entries(parsed).filter((entry) => typeof entry[1] === "string"),
    );
  } catch {
    return {};
  }
}

export function resolveNotice(tournamentId: string, fallback: string) {
  const custom = loadNotices()[tournamentId];
  if (typeof custom !== "string") return fallback;
  const trimmed = custom.trim();
  return trimmed || fallback;
}

export function saveNotice(tournamentId: string, text: string) {
  const next = { ...loadNotices(), [tournamentId]: text.trim() };
  commit(next);
}

export function resetNotice(tournamentId: string) {
  const next = { ...loadNotices() };
  delete next[tournamentId];
  commit(next);
}

export function hasCustomNotice(tournamentId: string) {
  return typeof loadNotices()[tournamentId] === "string";
}

function commit(notices: Record<string, string>) {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(notices));
  noteLocalWrite(STORAGE_KEY);
  window.dispatchEvent(new Event(NOTICES_EVENT));
}
