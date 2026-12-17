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

export function createEntry(input: NewEntry) {
  const entry = addEntry(input);
  void pushSheet("create", entry);
  return entry;
}

export function saveEntry(id: string, patch: EntryUpdate) {
  const entries = updateEntry(id, patch);
  const entry = entries.find((item) => item.id === id);
  if (entry) void pushSheet("update", entry);
  return entries;
}

export function removeEntry(id: string) {
  const current = loadEntries().find((item) => item.id === id);
  const entries = deleteEntry(id);
  if (current) void pushSheet("delete", current);
  return entries;
}

export function togglePayment(id: string, paid: boolean) {
  const entries = setEntryPaid(id, paid);
  const entry = entries.find((item) => item.id === id);
  if (entry) void pushSheet("togglePayment", entry);
  return entries;
}

export function removeEntriesForTournament(tournamentId: string) {
  const gone = loadEntries().filter((item) => item.tournamentId === tournamentId);
  const entries = deleteEntriesForTournament(tournamentId);
  for (const entry of gone) void pushSheet("delete", entry);
  return entries;
}

export function resetEntries() {
  const gone = loadEntries();
  const entries = clearEntries();
  for (const entry of gone) void pushSheet("delete", entry);
  return entries;
}

async function pushSheet(action: EntryAction, entry: Entry) {
  const url = loadSiteSettings().sheetWebhookUrl.trim();
  if (!url) return;
  try {
    await fetch(url, {
      method: "POST",
      mode: "no-cors",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify(sheetPayload(action, entry)),
    });
  } catch {
    // 시트 주소가 응답하지 않아도 이 브라우저의 접수 기록은 남겨 둡니다.
  }
}
