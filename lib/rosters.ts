import { noteLocalWrite } from "@/lib/cloud-publish";
import { createId } from "@/lib/runtime";
import type { Entry } from "@/types";

const STORAGE_KEY = "darts-portal-rosters";

/** 공개 명단이 바뀌면 참가 확인 화면이 이 이벤트로 다시 읽습니다. */
export const ROSTER_EVENT = "darts-portal-rosters";

export const rosterFields = ["division", "name", "phone", "card"] as const;
export type RosterField = (typeof rosterFields)[number];

export const rosterFieldLabel: Record<RosterField, string> = {
  division: "참가 부문",
  name: "이름",
  phone: "연락처",
  card: "카드번호",
};

const defaultFields: RosterField[] = ["division", "name"];

export type RosterPerson = {
  id: string;
  division: string;
  name: string;
  phone: string;
  card: string;
};

export type TournamentRoster = {
  tournamentId: string;
  published: boolean;
  /** 전체 확정 명단에 보여줄 항목. 이름·연락처·카드번호는 공개 화면에서 별표로 가립니다. */
  fields: RosterField[];
  people: RosterPerson[];
};

export function loadRosters(): TournamentRoster[] {
  if (typeof window === "undefined") return [];
  try {
    const parsed: unknown = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "");
    if (!Array.isArray(parsed)) return [];
    return parsed.flatMap((item) => {
      const roster = normalizeRoster(item);
      return roster ? [roster] : [];
    });
  } catch {
    return [];
  }
}

export function loadRoster(tournamentId: string): TournamentRoster {
  return loadRosters().find((item) => item.tournamentId === tournamentId) ?? emptyRoster(tournamentId);
}

export function saveRoster(roster: TournamentRoster) {
  const next = loadRosters().filter((item) => item.tournamentId !== roster.tournamentId);
  const untouched = !roster.published && roster.people.length === 0 && sameFields(roster.fields, defaultFields);
  if (!untouched) next.push(normalizeRoster(roster) ?? roster);
  commit(next);
}

export function deleteRoster(tournamentId: string) {
  commit(loadRosters().filter((item) => item.tournamentId !== tournamentId));
}

export function emptyRoster(tournamentId: string): TournamentRoster {
  return { tournamentId, published: false, fields: [...defaultFields], people: [] };
}

/** 전체 확정 명단용. 구분은 그대로 두고, 이름·연락처·카드번호는 일부만 남깁니다. */
export function maskRosterValue(field: RosterField, value: string) {
  const text = value.trim();
  if (!text) return "-";
  if (field === "division") return text;
  if (field === "name") return maskName(text);
  if (field === "phone") return maskPhone(text);
  return maskCard(text);
}

/** 입금 완료 엔트리를 공개 명단 행으로 바꿉니다. 부문이 여러 개면 부문마다 한 줄입니다. */
export function rosterRowsFromPaid(entries: Entry[]) {
  return entries.flatMap((entry) => {
    const name = entry.name.trim();
    if (!name) return [];
    const divisions = divisionLabels(entry);
    return divisions.map((division) => ({
      division,
      name,
      phone: entry.phone.trim(),
      card: (entry.cardNumber ?? "").replace(/\D/g, ""),
    }));
  });
}

export function parseRosterPaste(text: string) {
  const people: { division: string; name: string }[] = [];
  let skipped = 0;
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) continue;
    const parsed = splitRosterLine(line);
    if (!parsed) {
      skipped += 1;
      continue;
    }
    people.push(parsed);
  }
  return { people, skipped };
}

export function appendRosterRows(
  people: RosterPerson[],
  rows: { division: string; name: string; phone?: string; card?: string }[],
) {
  const index = new Map(people.map((item, itemIndex) => [rosterKey(item.division, item.name), itemIndex]));
  const next = people.map((item) => ({ ...item }));
  let added = 0;
  let filled = 0;
  for (const row of rows) {
    const key = rosterKey(row.division, row.name);
    const at = index.get(key);
    const phone = row.phone?.trim() ?? "";
    const card = row.card?.replace(/\D/g, "") ?? "";
    if (at == null) {
      next.push({ id: createId(), division: row.division.trim(), name: row.name.trim(), phone, card });
      index.set(key, next.length - 1);
      added += 1;
      continue;
    }
    const current = next[at];
    const merged = {
      ...current,
      phone: current.phone.trim() ? current.phone : phone,
      card: current.card.trim() ? current.card : card,
    };
    if (merged.phone !== current.phone || merged.card !== current.card) {
      next[at] = merged;
      filled += 1;
    }
  }
  return { people: next, added, filled };
}

function divisionLabels(entry: Entry) {
  const fromPayment = [...new Set((entry.payment?.divisions ?? []).map((item) => item.label.trim()).filter(Boolean))];
  if (fromPayment.length > 0) return fromPayment;
  const fromExtras = [
    ...new Set(
      entry.extras
        .filter((item) => /디비전|부문|구분/.test(item.label) && item.value.trim())
        .map((item) => item.value.trim()),
    ),
  ];
  return fromExtras.length > 0 ? fromExtras : ["미지정"];
}

function maskName(name: string) {
  const chars = [...name];
  if (chars.length <= 1) return "*";
  if (chars.length === 2) return `${chars[0]}*`;
  return `${chars[0]}${"*".repeat(chars.length - 2)}${chars[chars.length - 1]}`;
}

function maskPhone(phone: string) {
  const digits = phone.replace(/\D/g, "");
  if (digits.length < 7) return "*".repeat(Math.max(4, digits.length));
  return `${digits.slice(0, 3)}-****-${digits.slice(-4)}`;
}

function maskCard(card: string) {
  const digits = card.replace(/\D/g, "");
  if (digits.length < 4) return "****";
  return `****-****-****-${digits.slice(-4)}`;
}

function sameFields(left: RosterField[], right: RosterField[]) {
  return left.length === right.length && left.every((field, index) => field === right[index]);
}

function splitRosterLine(line: string) {
  const tab = line.indexOf("\t");
  const comma = line.indexOf(",");
  const cut = tab >= 0 ? tab : comma;
  if (cut < 0) return null;
  const division = line.slice(0, cut).trim();
  const name = line.slice(cut + 1).trim();
  if (!division || !name) return null;
  return { division, name };
}

function rosterKey(division: string, name: string) {
  return `${division.trim()}\n${name.trim()}`;
}

function commit(rosters: TournamentRoster[]) {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(rosters));
  noteLocalWrite(STORAGE_KEY);
  window.dispatchEvent(new Event(ROSTER_EVENT));
}

function normalizeRoster(value: unknown): TournamentRoster | null {
  if (!value || typeof value !== "object") return null;
  const roster = value as Partial<TournamentRoster>;
  if (typeof roster.tournamentId !== "string") return null;
  const people = Array.isArray(roster.people)
    ? roster.people.flatMap((item) => {
        const person = normalizePerson(item);
        return person ? [person] : [];
      })
    : [];
  return {
    tournamentId: roster.tournamentId,
    published: roster.published === true,
    fields: readFields(roster.fields),
    people,
  };
}

function normalizePerson(value: unknown): RosterPerson | null {
  if (!value || typeof value !== "object") return null;
  const person = value as Partial<RosterPerson>;
  if (typeof person.id !== "string" || typeof person.division !== "string" || typeof person.name !== "string") return null;
  return {
    id: person.id,
    division: person.division,
    name: person.name,
    phone: typeof person.phone === "string" ? person.phone : "",
    card: typeof person.card === "string" ? person.card : "",
  };
}

function readFields(value: unknown): RosterField[] {
  if (!Array.isArray(value)) return [...defaultFields];
  return rosterFields.filter((field) => value.includes(field));
}
