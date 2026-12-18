import { noteLocalWrite } from "@/lib/cloud-publish";

export const SKETCH_EVENT = "darts-portal-sketches";

const STORAGE_KEY = "darts-portal-sketches";

/** 지난대회 현장 스케치. 엔트리 접수와 저장소를 나누고, 대회 id로만 묶습니다. */
export type SketchPhoto = {
  id: string;
  tournamentId: string;
  /** 지금 IndexedDB 키 또는 나중에 외부 저장소에서 지울 키. */
  storageKey: string;
  src: string;
  createdAt: string;
};

export function loadSketches(tournamentId?: string): SketchPhoto[] {
  const all = readAll();
  return tournamentId ? all.filter((item) => item.tournamentId === tournamentId) : all;
}

export function addSketches(photos: SketchPhoto[]) {
  if (photos.length === 0) return loadSketches();
  return commit([...photos, ...readAll()]);
}

export function deleteSketch(id: string) {
  return commit(readAll().filter((item) => item.id !== id));
}

export function deleteSketchesForTournament(tournamentId: string) {
  const all = readAll();
  const removed = all.filter((item) => item.tournamentId === tournamentId);
  commit(all.filter((item) => item.tournamentId !== tournamentId));
  return removed;
}

function commit(photos: SketchPhoto[]) {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(photos));
  noteLocalWrite(STORAGE_KEY);
  window.dispatchEvent(new Event(SKETCH_EVENT));
  return photos;
}

function readAll(): SketchPhoto[] {
  if (typeof window === "undefined") return [];
  try {
    const parsed: unknown = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "");
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isSketch);
  } catch {
    return [];
  }
}

function isSketch(value: unknown): value is SketchPhoto {
  if (!value || typeof value !== "object") return false;
  const photo = value as Partial<SketchPhoto>;
  return (
    typeof photo.id === "string" &&
    typeof photo.tournamentId === "string" &&
    typeof photo.storageKey === "string" &&
    typeof photo.src === "string" &&
    typeof photo.createdAt === "string"
  );
}
