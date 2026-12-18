import { noteLocalWrite } from "@/lib/cloud-publish";
import { readEntryPayment } from "@/lib/payment";
import { createId } from "@/lib/runtime";
import type { Entry, NewEntry } from "@/types";

const STORAGE_KEY = "darts-portal-entries";

/** 접수 목록이 바뀌면 관리자 화면이 이 이벤트로 다시 읽습니다. */
export const ENTRIES_EVENT = "darts-portal-entries";

/**
 * 접수 내역 저장소.
 * 화면은 이 브라우저 거울을 읽고, Firebase가 있으면 Firestore entries 로 맞춥니다.
 */

export function loadEntries(): Entry[] {
  if (typeof window === "undefined") return [];

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.flatMap((item) => {
      const entry = normalizeEntry(item);
      return entry ? [entry] : [];
    });
  } catch {
    return [];
  }
}

export function addEntry(input: NewEntry): Entry {
  const entry: Entry = {
    ...input,
    id: createId(),
    paid: false,
    createdAt: new Date().toISOString(),
  };
  commit([entry, ...loadEntries()]);
  return entry;
}

export type EntryUpdate = {
  name: string;
  englishName: string;
  phone: string;
  email: string;
  cardNumber: string;
  extras: Entry["extras"];
  paid: boolean;
  passwordHash?: string;
};

export function updateEntry(id: string, patch: EntryUpdate): Entry[] {
  return commit(
    loadEntries().map((entry) =>
      entry.id === id
        ? {
            ...entry,
            name: patch.name.trim(),
            englishName: patch.englishName.trim(),
            phone: patch.phone.trim(),
            email: patch.email.trim(),
            cardNumber: patch.cardNumber,
            extras: patch.extras,
            paid: patch.paid,
            passwordHash: patch.passwordHash ?? entry.passwordHash,
          }
        : entry,
    ),
  );
}

export function setEntryPaid(id: string, paid: boolean): Entry[] {
  return commit(
    loadEntries().map((entry) =>
      entry.id === id ? { ...entry, paid } : entry,
    ),
  );
}

export function deleteEntry(id: string): Entry[] {
  return commit(loadEntries().filter((entry) => entry.id !== id));
}

export function deleteEntriesForTournament(tournamentId: string) {
  return commit(loadEntries().filter((entry) => entry.tournamentId !== tournamentId));
}

export function clearEntries(): Entry[] {
  return commit([]);
}

function commit(entries: Entry[]) {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
  noteLocalWrite(STORAGE_KEY);
  window.dispatchEvent(new Event(ENTRIES_EVENT));
  return entries;
}

function normalizeEntry(value: unknown): Entry | null {
  if (!isEntry(value)) return null;
  const englishName = typeof value.englishName === "string" ? value.englishName : "";
  const email = typeof value.email === "string" ? value.email : "";
  const payment = readEntryPayment(value.payment);
  if (payment) return { ...value, englishName, email, payment };
  const rest = { ...value, englishName, email };
  delete rest.payment;
  return rest;
}

function isEntry(value: unknown): value is Entry {
  if (!value || typeof value !== "object") return false;
  const entry = value as Partial<Entry>;
  return (
    typeof entry.id === "string" &&
    typeof entry.tournamentId === "string" &&
    typeof entry.tournamentTitle === "string" &&
    typeof entry.name === "string" &&
    typeof entry.phone === "string" &&
    typeof entry.paid === "boolean" &&
    typeof entry.createdAt === "string" &&
    Array.isArray(entry.extras)
  );
}
