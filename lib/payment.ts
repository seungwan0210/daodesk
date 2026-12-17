import { limitOf } from "@/lib/capacity";
import type { EntryPayment, FeeDivision, TournamentPayment } from "@/types";

export function emptyPayment(): TournamentPayment {
  return {
    bankName: "",
    accountNumber: "",
    accountHolder: "",
    bankNote: "",
    paypalUrl: "",
    paypalEmail: "",
    paypalNote: "",
  };
}

export function formatMoney(currency: "KRW" | "USD", amount: number) {
  const value = Number.isFinite(amount) ? amount : 0;
  if (currency === "USD") {
    return `US$${value.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  }
  return `${Math.round(value).toLocaleString("ko-KR")}원`;
}

export function paymentMethodLabel(method: EntryPayment["method"]) {
  return method === "paypal" ? "해외 PayPal" : "국내 계좌이체";
}

export function selectedDivisions(divisions: FeeDivision[], ids: string[]) {
  const picked = new Set(ids);
  return divisions.filter((item) => picked.has(item.id) && item.label.trim());
}

export function quoteTotal(divisions: FeeDivision[], ids: string[], method: EntryPayment["method"]) {
  const picked = selectedDivisions(divisions, ids);
  if (method === "paypal") {
    return {
      currency: "USD" as const,
      amount: picked.reduce((sum, item) => sum + (item.usd ?? 0), 0),
      missing: picked.filter((item) => item.usd == null),
      lines: picked.map((item) => ({
        id: item.id,
        label: item.label,
        amount: item.usd ?? 0,
        unset: item.usd == null,
      })),
    };
  }
  return {
    currency: "KRW" as const,
    amount: picked.reduce((sum, item) => sum + item.krw, 0),
    missing: [] as FeeDivision[],
    lines: picked.map((item) => ({
      id: item.id,
      label: item.label,
      amount: item.krw,
      unset: false,
    })),
  };
}

/** PayPal.Me 주소면 합계 금액을 경로에 붙여 결제 화면으로 넘깁니다. */
export function paypalCheckoutUrl(raw: string, usd: number) {
  const trimmed = raw.trim();
  if (!trimmed) return "";
  const href = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const url = new URL(href);
    const host = url.hostname.replace(/^www\./, "").toLowerCase();
    const me = host === "paypal.me" || (host.endsWith("paypal.com") && url.pathname.toLowerCase().includes("/paypalme/"));
    if (!me || !(usd > 0)) return url.toString();
    const parts = url.pathname.split("/").filter(Boolean);
    const last = parts[parts.length - 1] ?? "";
    if (parts.length >= 2 && /^\d+(\.\d+)?(usd)?$/i.test(last)) parts.pop();
    const amount = Number.isInteger(usd) ? String(usd) : usd.toFixed(2);
    parts.push(`${amount}USD`);
    url.pathname = `/${parts.join("/")}`;
    return url.toString();
  } catch {
    return href;
  }
}

export function readDivisions(value: unknown): FeeDivision[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item) => {
    if (!item || typeof item !== "object") return [];
    const source = item as Partial<FeeDivision>;
    if (typeof source.id !== "string" || typeof source.label !== "string") return [];
    const label = source.label.trim();
    if (!label) return [];
    const krw = money(source.krw);
    const usd = money(source.usd);
    const limit = source.capacityLimit === null ? null : limitOf(source.capacityLimit);
    return [
      {
        id: source.id,
        label,
        krw: krw ?? 0,
        ...(usd == null ? {} : { usd }),
        ...(source.capacityLimit === null || limit != null ? { capacityLimit: limit } : {}),
      },
    ];
  });
}

export function readTournamentPayment(value: unknown): TournamentPayment {
  const source = value && typeof value === "object" ? (value as Partial<TournamentPayment>) : {};
  return {
    bankName: text(source.bankName),
    accountNumber: text(source.accountNumber),
    accountHolder: text(source.accountHolder),
    bankNote: text(source.bankNote),
    paypalUrl: text(source.paypalUrl),
    paypalEmail: text(source.paypalEmail),
    paypalNote: text(source.paypalNote),
  };
}

export function readEntryPayment(value: unknown): EntryPayment | undefined {
  if (!value || typeof value !== "object") return undefined;
  const source = value as Partial<EntryPayment>;
  if (source.method !== "bank" && source.method !== "paypal") return undefined;
  if (source.currency !== "KRW" && source.currency !== "USD") return undefined;
  const amount = money(source.amount);
  if (amount == null || typeof source.payerName !== "string") return undefined;
  const divisions = Array.isArray(source.divisions)
    ? source.divisions.flatMap((item) => {
        if (!item || typeof item !== "object") return [];
        const row = item as { id?: unknown; label?: unknown; amount?: unknown };
        if (typeof row.id !== "string" || typeof row.label !== "string") return [];
        const line = money(row.amount);
        if (line == null) return [];
        return [{ id: row.id, label: row.label, amount: line }];
      })
    : [];
  return {
    method: source.method,
    currency: source.currency,
    amount,
    payerName: source.payerName.trim(),
    divisions,
    bankName: text(source.bankName),
    accountNumber: text(source.accountNumber),
    accountHolder: text(source.accountHolder),
    bankNote: text(source.bankNote),
    paypalUrl: text(source.paypalUrl),
    paypalEmail: text(source.paypalEmail),
    paypalNote: text(source.paypalNote),
  };
}

function money(value: unknown) {
  if (typeof value === "number" && Number.isFinite(value) && value >= 0) return value;
  if (typeof value === "string" && value.trim()) {
    const parsed = Number(value.replace(/,/g, ""));
    if (Number.isFinite(parsed) && parsed >= 0) return parsed;
  }
  return undefined;
}

function text(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}
