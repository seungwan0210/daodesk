import { noteLocalWrite } from "@/lib/cloud-publish";

export const PODIUM_EVENT = "darts-portal-podium";

const STORAGE_KEY = "darts-portal-podium";

export type PodiumPlace = 1 | 2 | 3;

/** 지난 대회의 부문별 입상자. 사진 파일은 IndexedDB에 두고 여기에는 참조만 둡니다. */
export type PodiumSlot = {
  id: string;
  tournamentId: string;
  divisionId: string;
  place: PodiumPlace;
  name: string;
  storageKey: string;
  src: string;
};

export function loadPodium(tournamentId?: string): PodiumSlot[] {
  const all = readAll();
  return tournamentId ? all.filter((item) => item.tournamentId === tournamentId) : all;
}

export function writePodium(slot: PodiumSlot) {
  const rest = readAll().filter(
    (item) => !(item.tournamentId === slot.tournamentId && item.divisionId === slot.divisionId && item.place === slot.place),
  );
  const keep = Boolean(slot.name.trim() || slot.src.trim());
  return commit(keep ? [slot, ...rest] : rest);
}

export function deletePodiumForTournament(tournamentId: string) {
  const all = readAll();
  const removed = all.filter((item) => item.tournamentId === tournamentId);
  commit(all.filter((item) => item.tournamentId !== tournamentId));
  return removed;
}

function commit(slots: PodiumSlot[]) {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(slots));
  noteLocalWrite(STORAGE_KEY);
  window.dispatchEvent(new Event(PODIUM_EVENT));
  return slots;
}

function readAll(): PodiumSlot[] {
  if (typeof window === "undefined") return [];
  try {
    const parsed: unknown = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "");
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isSlot);
  } catch {
    return [];
  }
}

function isSlot(value: unknown): value is PodiumSlot {
  if (!value || typeof value !== "object") return false;
  const slot = value as Partial<PodiumSlot>;
  return (
    typeof slot.id === "string" &&
    typeof slot.tournamentId === "string" &&
    typeof slot.divisionId === "string" &&
    (slot.place === 1 || slot.place === 2 || slot.place === 3) &&
    typeof slot.name === "string" &&
    typeof slot.storageKey === "string" &&
    typeof slot.src === "string"
  );
}
