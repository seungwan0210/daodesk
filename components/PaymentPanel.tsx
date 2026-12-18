"use client";

import { useState } from "react";
import { ghostButtonClass } from "@/components/formStyles";
import { useLocale } from "@/components/useLocale";
import { formatMoney, paypalCheckoutUrl, quoteTotal } from "@/lib/payment";
import type { EntryPayment, FeeDivision, TournamentPayment } from "@/types";

export function EntryPaymentFields({
  divisions,
  info,
  selected,
  fullIds = [],
  lockedIds = [],
  method,
  payerName,
  onSelected,
  onMethod,
  onPayer,
}: {
  divisions: FeeDivision[];
  info: TournamentPayment;
  selected: string[];
  fullIds?: string[];
  lockedIds?: string[];
  method: EntryPayment["method"];
  payerName: string;
  onSelected: (ids: string[]) => void;
  onMethod: (method: EntryPayment["method"]) => void;
  onPayer: (value: string) => void;
}) {
  const { t } = useLocale();
  const pay = t.pay;
  const openSelected = selected.filter((id) => !fullIds.includes(id) && !lockedIds.includes(id));
  const quote = quoteTotal(divisions, openSelected, method);
  const paypalUrl = paypalCheckoutUrl(info.paypalUrl, quote.currency === "USD" ? quote.amount : 0);

  function toggle(id: string) {
    if (fullIds.includes(id) || lockedIds.includes(id)) return;
    onSelected(selected.includes(id) ? selected.filter((item) => item !== id) : [...selected, id]);
  }

  return (
    <div className="mt-8 border-t border-[#eaeaea] pt-6">
      <h4 className="text-sm font-medium">{pay.divisions}</h4>
      <ul className="mt-3">
        {divisions.map((division) => {
          const full = fullIds.includes(division.id);
          const locked = full || lockedIds.includes(division.id);
          const on = selected.includes(division.id) && !locked;
          const price = method === "paypal" ? (division.usd == null ? pay.noUsd : formatMoney("USD", division.usd)) : formatMoney("KRW", division.krw);
          if (locked) {
            return (
              <li key={division.id}>
                <div className="flex items-center justify-between gap-3 border-b border-[#eaeaea] py-3 text-sm text-[#8a8a8a]" aria-disabled="true">
                  <span>
                    {division.label}
                    {full ? <span className="ml-2 text-[11px] tracking-[0.08em]">{pay.full}</span> : <span className="ml-2 text-[11px] tracking-[0.08em]">{pay.pending}</span>}
                  </span>
                  <span>{price}</span>
                </div>
              </li>
            );
          }
          return (
            <li key={division.id}>
              <label className="flex cursor-pointer items-center justify-between gap-3 border-b border-[#eaeaea] py-3 text-sm">
                <span className="flex items-center gap-2">
                  <input type="checkbox" checked={on} onChange={() => toggle(division.id)} />
                  {division.label}
                </span>
                <span className={on ? "font-medium" : "text-[#8a8a8a]"}>{price}</span>
              </label>
            </li>
          );
        })}
      </ul>

      <div className="mt-5 grid grid-cols-2 gap-2" role="group" aria-label={pay.method}>
        {(["bank", "paypal"] as const).map((item) => (
          <button
            key={item}
            type="button"
            aria-pressed={method === item}
            onClick={() => onMethod(item)}
            className={method === item ? "btn-solid w-full" : `${ghostButtonClass} w-full`}
          >
            {item === "paypal" ? pay.paypal : pay.bank}
          </button>
        ))}
      </div>

      <div className="mt-5 border border-[#111111] p-4">
        <p className="text-[11px] tracking-[0.16em] text-[#8a8a8a]">{pay.total}</p>
        <p className="mt-1 text-3xl font-medium tracking-tight">{formatMoney(quote.currency, quote.amount)}</p>
        {quote.lines.length > 0 ? (
          <ul className="mt-3 space-y-1 text-xs text-[#6d6d6d]">
            {quote.lines.map((line) => (
              <li key={line.id} className="flex justify-between gap-3">
                <span>{line.label}</span>
                <span>{line.unset ? pay.noUsd : formatMoney(quote.currency, line.amount)}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-xs text-[#8a8a8a]">{pay.sumHint}</p>
        )}
        {quote.missing.length > 0 ? (
          <p className="mt-3 text-xs leading-5">{t.form.paypalMissing}</p>
        ) : null}
      </div>

      {method === "bank" ? (
        <div className="mt-4 border border-[#eaeaea] bg-[#f7f7f7] p-4 text-sm">
          <p className="text-[11px] tracking-[0.16em] text-[#8a8a8a]">{pay.domestic}</p>
          <dl className="mt-3 space-y-2">
            <Row label={pay.bankName} value={info.bankName || pay.pendingInfo} />
            <Row label={pay.holder} value={info.accountHolder || pay.pendingInfo} />
            <div className="flex items-end justify-between gap-3">
              <div className="min-w-0 flex-1">
                <dt className="text-xs text-[#8a8a8a]">{pay.account}</dt>
                <dd className="mt-1 break-all text-base font-medium">{info.accountNumber || pay.pendingInfo}</dd>
              </div>
              {info.accountNumber ? <CopyButton label={pay.copyAccount} value={info.accountNumber} /> : null}
            </div>
            <Row label={pay.amountDue} value={formatMoney("KRW", quote.amount)} />
          </dl>
          {info.bankNote ? <p className="mt-3 text-xs leading-5 text-[#6d6d6d]">{info.bankNote}</p> : null}
          <label className="mt-4 block text-sm font-medium">
            {pay.payer}
            <input
              value={payerName}
              onChange={(event) => onPayer(event.target.value)}
              placeholder={pay.payerPlaceholder}
              className="mt-2 w-full border border-[#eaeaea] bg-white px-3 py-2.5 outline-none focus:border-[#111111]"
            />
          </label>
        </div>
      ) : (
        <div className="mt-4 border border-[#eaeaea] bg-[#f7f7f7] p-4 text-sm">
          <p className="text-[11px] tracking-[0.16em] text-[#8a8a8a]">{pay.overseas}</p>
          <p className="mt-3 text-base font-medium">{pay.paypalAmount} {formatMoney("USD", quote.amount)}</p>
          <div className="mt-3 flex items-end justify-between gap-3">
            <div className="min-w-0 flex-1">
              <p className="text-xs text-[#8a8a8a]">{pay.paypalEmail}</p>
              <p className="mt-1 break-all font-medium">{info.paypalEmail || pay.pendingInfo}</p>
            </div>
            {info.paypalEmail ? <CopyButton label={pay.copy} value={info.paypalEmail} /> : null}
          </div>
          {info.paypalNote ? <p className="mt-3 text-xs leading-5 text-[#6d6d6d]">{info.paypalNote}</p> : null}
          {paypalUrl ? (
            <a href={paypalUrl} target="_blank" rel="noreferrer" className="mt-4 inline-block bg-[#111111] px-4 py-3 text-xs tracking-[0.14em] text-white">
              {pay.openPaypal}
            </a>
          ) : null}
          <label className="mt-4 block text-sm font-medium">
            {pay.paypalPayer}
            <input
              value={payerName}
              onChange={(event) => onPayer(event.target.value)}
              placeholder={pay.paypalPayerPlaceholder}
              className="mt-2 w-full border border-[#eaeaea] bg-white px-3 py-2.5 outline-none focus:border-[#111111]"
            />
          </label>
        </div>
      )}
    </div>
  );
}

export function PaymentReceipt({ payment, paid }: { payment: EntryPayment; paid: boolean }) {
  const { t } = useLocale();
  const pay = t.pay;
  const paypalUrl = paypalCheckoutUrl(payment.paypalUrl, payment.currency === "USD" ? payment.amount : 0);
  return (
    <div className="mt-6 border border-[#111111] p-4 text-sm">
      <p className="text-[11px] tracking-[0.16em] text-[#8a8a8a]">{pay.total}</p>
      <p className="mt-1 text-3xl font-medium tracking-tight">{formatMoney(payment.currency, payment.amount)}</p>
      <p className="mt-3">{pay.method} · {payment.method === "paypal" ? pay.paypal : pay.bank}</p>
      {payment.divisions.length > 0 ? (
        <ul className="mt-2 space-y-1 text-xs text-[#6d6d6d]">
          {payment.divisions.map((item) => (
            <li key={item.id} className="flex justify-between gap-3">
              <span>{item.label}</span>
              <span>{formatMoney(payment.currency, item.amount)}</span>
            </li>
          ))}
        </ul>
      ) : null}
      {payment.method === "bank" ? (
        <dl className="mt-4 space-y-2 border-t border-[#eaeaea] pt-4">
          <Row label={pay.bankName} value={payment.bankName || "-"} />
          <Row label={pay.holder} value={payment.accountHolder || "-"} />
          <div className="flex items-end justify-between gap-3">
            <div className="min-w-0 flex-1">
              <dt className="text-xs text-[#8a8a8a]">{pay.account}</dt>
              <dd className="mt-1 break-all font-medium">{payment.accountNumber || "-"}</dd>
            </div>
            {payment.accountNumber ? <CopyButton label={pay.copyAccount} value={payment.accountNumber} /> : null}
          </div>
          <Row label={pay.payer} value={payment.payerName || "-"} />
        </dl>
      ) : (
        <div className="mt-4 space-y-3 border-t border-[#eaeaea] pt-4">
          <div className="flex items-end justify-between gap-3">
            <div className="min-w-0 flex-1">
              <p className="text-xs text-[#8a8a8a]">{pay.paypalEmail}</p>
              <p className="mt-1 break-all font-medium">{payment.paypalEmail || "-"}</p>
            </div>
            {payment.paypalEmail ? <CopyButton label={pay.copy} value={payment.paypalEmail} /> : null}
          </div>
          <p>{pay.paypalPayer} · {payment.payerName || "-"}</p>
          {paypalUrl ? (
            <a href={paypalUrl} target="_blank" rel="noreferrer" className="inline-block border border-[#111111] px-4 py-2.5 text-xs tracking-[0.12em]">
              {pay.openPaypal}
            </a>
          ) : null}
        </div>
      )}
      {payment.method === "bank" && payment.bankNote ? <p className="mt-3 text-xs leading-5 text-[#6d6d6d]">{payment.bankNote}</p> : null}
      {payment.method === "paypal" && payment.paypalNote ? <p className="mt-3 text-xs leading-5 text-[#6d6d6d]">{payment.paypalNote}</p> : null}
      <p className="mt-4 border-t border-[#eaeaea] pt-3 text-sm font-medium">{paid ? pay.paid : pay.unpaid}</p>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-3">
      <dt className="text-xs text-[#8a8a8a]">{label}</dt>
      <dd className="text-right font-medium">{value}</dd>
    </div>
  );
}

function CopyButton({ label, value }: { label: string; value: string }) {
  const { t } = useLocale();
  const [notice, setNotice] = useState("");

  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setNotice(t.pay.copied);
    } catch {
      setNotice(t.pay.copyFailed);
    }
    window.setTimeout(() => setNotice(""), 1600);
  }

  return (
    <div className="shrink-0 text-right">
      <button type="button" onClick={copy} className="whitespace-nowrap border border-[#111111] px-3 py-1.5 text-xs tracking-[0.04em]">
        {label}
      </button>
      {notice ? (
        <p className="mt-1 text-xs" role="status">
          {notice}
        </p>
      ) : null}
    </div>
  );
}
