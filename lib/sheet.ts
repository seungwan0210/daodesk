import type { Entry } from "@/types";

const commonHeaders = ["대회", "이름", "연락처", "카드번호", "입금", "신청시각", "결제수단", "통화", "금액", "결제자", "참가부문"];

export function entriesToSheet(entries: Entry[]) {
  const labels = extraLabels(entries);
  const header = [...commonHeaders, ...labels, "신청언어", "영문명", "이메일"];
  const rows = entries.map((entry) => [
    entry.tournamentTitle,
    entry.name,
    entry.phone,
    entry.cardNumber ?? "",
    entry.paid ? "입금완료" : "입금대기",
    entry.createdAt,
    entry.payment ? (entry.payment.method === "paypal" ? "해외 PayPal" : "국내 계좌이체") : "",
    entry.payment?.currency ?? "",
    entry.payment ? String(entry.payment.amount) : "",
    entry.payment?.payerName ?? "",
    entry.payment?.divisions.map((item) => item.label).join(", ") ?? "",
    ...labels.map((label) => entry.extras.find((item) => item.label === label)?.value ?? ""),
    (entry.entryLang ?? "").toUpperCase(),
    entry.englishName ?? "",
    entry.email ?? "",
  ]);
  return { header, rows };
}

export function toCsv(entries: Entry[]) {
  const { header, rows } = entriesToSheet(entries);
  return [header, ...rows].map((row) => row.map(csvCell).join(",")).join("\n");
}

export function toSheetText(entries: Entry[]) {
  const { header, rows } = entriesToSheet(entries);
  return [header, ...rows].map((row) => row.join("\t")).join("\n");
}

export function downloadCsv(entries: Entry[], filename = "entries.csv") {
  const blob = new Blob([`\uFEFF${toCsv(entries)}`], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

function extraLabels(entries: Entry[]) {
  const labels: string[] = [];
  for (const entry of entries) {
    for (const extra of entry.extras) {
      if (!labels.includes(extra.label)) labels.push(extra.label);
    }
  }
  return labels;
}

function csvCell(value: string) {
  if (/[",\n]/.test(value)) return `"${value.replaceAll('"', '""')}"`;
  return value;
}
