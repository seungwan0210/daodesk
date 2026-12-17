import type { Tournament, TournamentStatus } from "@/types";

/**
 * 시간을 넣으면 그 시각이 상태보다 우선합니다.
 * 엔트리 시작 전은 예정, 시작 후는 모집중, 마감 시각 후는 마감, 대회일이 끝나면 종료입니다.
 */
export function liveStatus(tournament: Tournament, now: number | null): TournamentStatus {
  if (now == null) return tournament.status;
  const eventEnd = endOfEventDay(tournament.eventAt);
  if (eventEnd != null && now > eventEnd) return "종료";

  const close = timestamp(tournament.deadlineAt);
  if (close != null && now >= close) return "마감";

  const open = timestamp(tournament.entryOpensAt);
  if (open != null && now < open) return "예정";
  if (open != null && now >= open) return "모집중";

  return tournament.status;
}

export function acceptsEntries(status: TournamentStatus) {
  return status === "모집중" || status === "마감임박";
}

export function hasSchedule(tournament: Pick<Tournament, "entryOpensAt" | "deadlineAt" | "eventAt">) {
  return Boolean(tournament.entryOpensAt?.trim() || tournament.deadlineAt?.trim() || tournament.eventAt?.trim());
}

export function applyLiveStatus(list: Tournament[], now: number | null) {
  return list.map((item) => {
    const status = liveStatus(item, now);
    return status === item.status ? item : { ...item, status };
  });
}

export function formatDeadline(iso?: string, locale = "ko") {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeStyle: "short" }).format(date);
}

export function deadlineInputValue(iso?: string) {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function deadlineFromInput(value: string) {
  if (!value.trim()) return "";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "" : date.toISOString();
}

export function formatEventDay(value?: string, locale = "ko") {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value?.trim() ?? "");
  if (!match) return "";
  const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  return new Intl.DateTimeFormat(locale, { dateStyle: "long" }).format(date);
}

function timestamp(value?: string) {
  if (!value?.trim()) return null;
  const time = Date.parse(value);
  return Number.isNaN(time) ? null : time;
}

function endOfEventDay(value?: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value?.trim() ?? "");
  if (!match) return null;
  return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]), 23, 59, 59, 999).getTime();
}
