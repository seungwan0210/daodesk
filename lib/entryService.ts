import {
  addEntry,
  clearEntries,
  deleteEntriesForTournament,
  deleteEntry,
  loadEntries,
  setEntryPaid,
  updateEntry,
  type EntryUpdate,
} from "@/lib/entries";
import { loadSiteSettings } from "@/lib/site-settings";
import type { Entry, NewEntry } from "@/types";

/** 시트에 보내는 동작. 지금은 브라우저에 저장한 뒤, 주소가 있으면 같은 내용을 보냅니다. */
export type EntryAction = "create" | "update" | "delete" | "togglePayment";

const baseColumns = ["동작", "id", "대회", "이름", "연락처", "카드번호", "입금", "신청시각", "결제수단", "통화", "금액", "결제자", "참가부문"] as const;

/**
 * 공통 열 뒤에 대회별 질문 답변이 라벨 순으로 붙습니다.
 * Apps Script doPost 에서는 e.postData.contents 를 JSON.parse 하면 됩니다.
 */
export function sheetPayload(action: EntryAction, entry: Entry) {
  const answers = entry.extras.map((item) => ({
    fieldId: item.fieldId,
    label: item.label,
    value: item.value,
  }));
  const fields = {
    동작: action,
    id: entry.id,
    대회: entry.tournamentTitle,
    이름: entry.name,
    연락처: entry.phone,
    카드번호: entry.cardNumber ?? "",
    입금: entry.paid ? "입금완료" : "입금대기",
    신청시각: entry.createdAt,
    결제수단: entry.payment ? (entry.payment.method === "paypal" ? "해외 PayPal" : "국내 계좌이체") : "",
    통화: entry.payment?.currency ?? "",
    금액: entry.payment ? String(entry.payment.amount) : "",
    결제자: entry.payment?.payerName ?? "",
    참가부문: entry.payment?.divisions.map((item) => item.label).join(", ") ?? "",
    신청언어: (entry.entryLang ?? "").toUpperCase(),
    영문명: entry.englishName ?? "",
    이메일: entry.email ?? "",
  };
  return {
    action,
    entryId: entry.id,
    tournamentId: entry.tournamentId,
    entryLang: entry.entryLang ?? "",
    columns: [...baseColumns, ...answers.map((item) => item.label), "신청언어", "영문명", "이메일"],
    row: [...baseColumns.map((column) => fields[column]), ...answers.map((item) => item.value), fields.신청언어, fields.영문명, fields.이메일],
    fields,
    answers,
  };
}

/** local은 시트 주소가 없음. attempted는 보내기를 시작함. no-cors라 시트 수락 여부는 모릅니다. */
export type SheetResult = "local" | "attempted" | "failed";

export function sheetResultText(result: SheetResult) {
  if (result === "attempted") {
    return "이 브라우저에 저장했고, 시트 주소로 보내기를 시도했습니다. 시트 응답 내용은 확인할 수 없습니다.";
  }
  if (result === "failed") return "이 브라우저에는 저장됐지만 시트 전송에 실패했습니다.";
  return "이 브라우저에만 저장했습니다. 시트 주소가 없습니다.";
}

export async function createEntry(input: NewEntry) {
  const entry = addEntry(input);
  const sheet = await pushSheet("create", entry);
  return { entry, sheet };
}

export async function saveEntry(id: string, patch: EntryUpdate) {
  const entries = updateEntry(id, patch);
  const entry = entries.find((item) => item.id === id);
  const sheet = entry ? await pushSheet("update", entry) : "local";
  return { entries, sheet };
}

export async function removeEntry(id: string) {
  const current = loadEntries().find((item) => item.id === id);
  const entries = deleteEntry(id);
  const sheet = current ? await pushSheet("delete", current) : "local";
  return { entries, sheet };
}

export async function togglePayment(id: string, paid: boolean) {
  const entries = setEntryPaid(id, paid);
  const entry = entries.find((item) => item.id === id);
  const sheet = entry ? await pushSheet("togglePayment", entry) : "local";
  return { entries, sheet };
}

export async function removeEntriesForTournament(tournamentId: string) {
  const gone = loadEntries().filter((item) => item.tournamentId === tournamentId);
  const entries = deleteEntriesForTournament(tournamentId);
  const sheet = await pushMany("delete", gone);
  return { entries, sheet };
}

export async function resetEntries() {
  const gone = loadEntries();
  const entries = clearEntries();
  const sheet = await pushMany("delete", gone);
  return { entries, sheet };
}

async function pushMany(action: EntryAction, entries: Entry[]): Promise<SheetResult> {
  if (entries.length === 0) {
    return loadSiteSettings().sheetWebhookUrl.trim() ? "attempted" : "local";
  }
  const results = await Promise.all(entries.map((entry) => pushSheet(action, entry)));
  if (results.includes("failed")) return "failed";
  if (results.every((item) => item === "local")) return "local";
  return "attempted";
}

async function pushSheet(action: EntryAction, entry: Entry): Promise<SheetResult> {
  const url = loadSiteSettings().sheetWebhookUrl.trim();
  if (!url) return "local";
  try {
    await fetch(url, {
      method: "POST",
      mode: "no-cors",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify(sheetPayload(action, entry)),
    });
    return "attempted";
  } catch {
    return "failed";
  }
}
