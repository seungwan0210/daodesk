import type { Entry, FeeDivision, Tournament, TournamentStatus } from "@/types";
import { liveStatus } from "@/lib/tournament-status";

/** 양수면 그 인원으로 제한하고, 없거나 0 이하면 제한이 없습니다. */
export function limitOf(value: number | null | undefined) {
  if (typeof value !== "number" || !Number.isFinite(value)) return null;
  const next = Math.floor(value);
  return next > 0 ? next : null;
}

export function divisionCapacityLine(tournament: Tournament, entries: Entry[] | null) {
  if (!entries) return "부문 인원 확인 중";
  const divisions = (tournament.divisions ?? []).filter((item) => item.label.trim() && limitOf(item.capacityLimit) != null);
  if (divisions.length === 0) return "부문 정원 없음";
  return divisions
    .map((item) => `${item.label} ${divisionPaidCount(entries, tournament.id, item.id)}/${limitOf(item.capacityLimit)}`)
    .join(" · ");
}

export function paidEntries(entries: Entry[], tournamentId: string) {
  return entries.filter((entry) => entry.tournamentId === tournamentId && entry.paid);
}

export function divisionPaidCount(entries: Entry[], tournamentId: string, divisionId: string) {
  return paidEntries(entries, tournamentId).filter((entry) =>
    (entry.payment?.divisions ?? []).some((item) => item.id === divisionId),
  ).length;
}

export function divisionIsFull(division: Pick<FeeDivision, "capacityLimit">, paid: number) {
  const limit = limitOf(division.capacityLimit);
  return limit != null && paid >= limit;
}

function pricedDivisions(tournament: Tournament) {
  return (tournament.divisions ?? []).filter((item) => item.label.trim());
}

/** 신청할 수 있는 부문이 모두 정원에 찼는지 봅니다. 제한이 없는 부문이 있으면 아닙니다. */
export function everyDivisionFull(tournament: Tournament, entries: Entry[]) {
  const divisions = pricedDivisions(tournament);
  if (divisions.length === 0) return false;
  return divisions.every((item) => divisionIsFull(item, divisionPaidCount(entries, tournament.id, item.id)));
}

export function registrationStatus(
  tournament: Tournament,
  entries: Entry[],
  now: number | null,
  countsReady = true,
): TournamentStatus {
  const timed = liveStatus(tournament, now);
  if (timed === "종료" || timed === "예정" || timed === "마감") return timed;
  if (tournament.closedEarly) return "마감";
  if (countsReady && everyDivisionFull(tournament, entries)) return "마감";
  return timed;
}

export function closeMessage(reason: ReturnType<typeof closeReason>) {
  if (reason === "early") return "관리자가 접수를 마감했습니다.";
  if (reason === "full") return "입금이 완료된 인원이 정원에 도달해 마감되었습니다.";
  if (reason === "wait") return "엔트리 시작 전에는 신청할 수 없습니다.";
  if (reason === "schedule") return "엔트리가 마감되었습니다.";
  return "";
}

export function closeReason(tournament: Tournament, entries: Entry[], now: number | null) {
  const timed = liveStatus(tournament, now);
  if (timed === "예정") return "wait" as const;
  if (timed === "종료" || timed === "마감") return "schedule" as const;
  if (tournament.closedEarly) return "early" as const;
  if (everyDivisionFull(tournament, entries)) return "full" as const;
  return "open" as const;
}
