"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { EntryContact } from "@/components/EntryContact";
import { EntryPaymentFields, PaymentReceipt } from "@/components/PaymentPanel";
import { inputClass, primaryButtonClass } from "@/components/formStyles";
import { useEntries } from "@/components/useEntries";
import { useLocale } from "@/components/useLocale";
import { useNow } from "@/components/useNow";
import { closeReason, divisionIsFull, divisionPaidCount, limitOf } from "@/lib/capacity";
import { canonicalTournament } from "@/lib/catalog";
import { hashPassword } from "@/lib/community";
import { createEntry } from "@/lib/entryService";
import { loadEntries } from "@/lib/entries";
import { closeCopy } from "@/lib/form-copy";
import { optionLabel } from "@/lib/localize";
import { emptyPayment, quoteTotal } from "@/lib/payment";
import { loadSiteSettings } from "@/lib/site-settings";
import type { EntryPayment, Tournament } from "@/types";

export function EntryForm({ tournament }: { tournament: Tournament }) {
  const [name, setName] = useState("");
  const [englishName, setEnglishName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [cardNumber, setCardNumber] = useState("");
  const [pin, setPin] = useState("");
  const [extras, setExtras] = useState<Record<string, string>>({});
  const [selectedDivisions, setSelectedDivisions] = useState<string[]>([]);
  const [payMethod, setPayMethod] = useState<EntryPayment["method"]>("bank");
  const [payerName, setPayerName] = useState("");
  const [error, setError] = useState("");
  const [submitted, setSubmitted] = useState<{ name: string; payment?: EntryPayment; sheet: "local" | "attempted" | "failed" } | null>(null);
  const { locale, t } = useLocale();
  const now = useNow();
  const storedEntries = useEntries();
  const divisions = (tournament.divisions ?? []).filter((item) => item.label.trim());
  const fullIds = divisions
    .filter((division) => storedEntries != null && divisionIsFull(division, divisionPaidCount(storedEntries, tournament.id, division.id)))
    .map((division) => division.id);
  const lockedIds = divisions
    .filter((division) => storedEntries == null && limitOf(division.capacityLimit) != null)
    .map((division) => division.id);
  const blockedKey = [...fullIds, ...lockedIds].join("|");

  useEffect(() => {
    const blocked = new Set(blockedKey ? blockedKey.split("|") : []);
    setSelectedDivisions((current) => {
      const next = current.filter((id) => !blocked.has(id));
      return next.length === current.length ? current : next;
    });
  }, [blockedKey]);
  const paymentInfo = tournament.payment ?? emptyPayment();

  function formatWhen(iso: string | undefined, locale: string) {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeStyle: "short" }).format(date);
}

function updateExtra(id: string, value: string) {
    setExtras((current) => ({ ...current, [id]: value }));
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fresh = loadEntries();
    const reason = closeReason(tournament, fresh, Date.now());
    if (reason !== "open") {
      setError(closeCopy(t.form, reason, formatWhen(tournament.entryOpensAt, locale)));
      return;
    }
    const trimmedName = name.trim();
    const trimmedEnglishName = englishName.trim();
    const trimmedPhone = phone.trim();
    const trimmedEmail = email.trim();

    if (!trimmedName) {
      setError(t.form.needName);
      return;
    }
    if (!trimmedEnglishName) {
      setError(t.form.needEnglishName);
      return;
    }
    if (!/^[\d\-+()\s]{8,20}$/.test(trimmedPhone)) {
      setError(t.form.needPhone);
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError(t.form.needEmail);
      return;
    }
    const digits = cardNumber.replace(/\D/g, "");
    if (digits.length !== 16) {
      setError(t.form.needCard);
      return;
    }
    if (!/^\d{4}$/.test(pin)) {
      setError(t.form.needPin);
      return;
    }

    for (const field of tournament.extraFields) {
      const value = (extras[field.id] ?? "").trim();
      if (field.required && !value) {
        setError(t.form.needField.replace("{label}", field.label));
        return;
      }
    }

    let payment: EntryPayment | undefined;
    if (divisions.length > 0) {
      if (
        divisions.some(
          (division) =>
            selectedDivisions.includes(division.id) && divisionIsFull(division, divisionPaidCount(fresh, tournament.id, division.id)),
        )
      ) {
        setError(t.form.divisionFull);
        return;
      }
      const quote = quoteTotal(divisions, selectedDivisions, payMethod);
      if (quote.lines.length === 0) {
        setError(t.form.needDivision);
        return;
      }
      if (quote.missing.length > 0) {
        setError(t.form.paypalMissing);
        return;
      }
      const payer = payerName.trim();
      if (!payer) {
        setError(payMethod === "bank" ? t.form.needPayer : t.form.needPaypalPayer);
        return;
      }
      payment = {
        method: payMethod,
        currency: quote.currency,
        amount: quote.amount,
        payerName: payer,
        divisions: quote.lines.map((line) => ({ id: line.id, label: line.label, amount: line.amount })),
        bankName: paymentInfo.bankName,
        accountNumber: paymentInfo.accountNumber,
        accountHolder: paymentInfo.accountHolder,
        bankNote: paymentInfo.bankNote,
        paypalUrl: paymentInfo.paypalUrl,
        paypalEmail: paymentInfo.paypalEmail,
        paypalNote: paymentInfo.paypalNote,
      };
    }

    const base = canonicalTournament(loadSiteSettings(), tournament.id) ?? tournament;
    if (payment) {
      payment = {
        ...payment,
        divisions: payment.divisions.map((line) => ({
          ...line,
          label: base.divisions?.find((item) => item.id === line.id)?.label || line.label,
        })),
        bankNote: base.payment?.bankNote ?? payment.bankNote,
        paypalNote: base.payment?.paypalNote ?? payment.paypalNote,
      };
    }
    const { sheet } = await createEntry({
      tournamentId: tournament.id,
      tournamentTitle: base.title || tournament.title,
      name: trimmedName,
      englishName: trimmedEnglishName,
      phone: trimmedPhone,
      email: trimmedEmail,
      cardNumber: digits,
      passwordHash: await hashPassword(pin),
      entryLang: locale,
      extras: (base.extraFields.length > 0 ? base.extraFields : tournament.extraFields)
        .map((field) => ({
          fieldId: field.id,
          label: field.label,
          value: (extras[field.id] ?? "").trim(),
        }))
        .filter((item) => item.value.length > 0),
      payment,
    });

    setSubmitted({ name: trimmedName, payment, sheet });
    setError("");
  }

  if (submitted) {
    return (
      <div>
        <p className="text-[11px] tracking-[0.18em]">{t.form.saved}</p>
        <h2 className="mt-3 text-xl font-medium leading-snug">
          {t.form.savedBody.replace("{name}", submitted.name).replace("{title}", tournament.title)}
        </h2>
        {submitted.payment ? <PaymentReceipt payment={submitted.payment} paid={false} /> : null}
        <p className="mt-4 text-sm leading-6 text-[#6d6d6d]">
          {submitted.sheet === "attempted" ? t.form.sheetSent : submitted.sheet === "failed" ? t.form.sheetFailed : t.form.sheetLocal}
        </p>
        <Link href="/entries" className={`mt-5 inline-block ${primaryButtonClass}`}>
          {t.form.savedLink}
        </Link>
        <EntryContact />
      </div>
    );
  }

  const reasonNow = storedEntries ? closeReason(tournament, storedEntries, now) : "open";
  if (reasonNow !== "open") {
    return (
      <div>
        <h3 className="text-lg font-medium">{t.form.title}</h3>
        <p className="mt-3 border border-[#eaeaea] bg-[#f7f7f7] p-4 text-sm leading-6">{closeCopy(t.form, reasonNow, formatWhen(tournament.entryOpensAt, locale))}</p>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate>
      <h3 className="text-lg font-medium">{t.form.title}</h3>
      <div className="mt-4 space-y-4">
        <label className="block text-sm font-semibold">
          {t.form.name}
          <input
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder={t.form.namePlaceholder}
            autoComplete="name"
            className={inputClass}
          />
        </label>
        <label className="block text-sm font-semibold">
          {t.form.englishName}
          <input
            value={englishName}
            onChange={(event) => setEnglishName(event.target.value)}
            placeholder={t.form.englishNamePlaceholder}
            autoComplete="name"
            className={inputClass}
          />
        </label>
        <label className="block text-sm font-semibold">
          {t.form.phone}
          <input
            value={phone}
            onChange={(event) => setPhone(event.target.value)}
            placeholder="010-0000-0000"
            autoComplete="tel"
            inputMode="tel"
            className={inputClass}
          />
        </label>
        <label className="block text-sm font-semibold">
          {t.form.email}
          <input
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder={t.form.emailPlaceholder}
            autoComplete="email"
            inputMode="email"
            className={inputClass}
          />
        </label>
        <label className="block text-sm font-semibold">
          {t.form.card}
          <input
            value={cardNumber}
            onChange={(event) => setCardNumber(event.target.value)}
            placeholder={t.form.cardPlaceholder}
            inputMode="numeric"
            autoComplete="off"
            className={inputClass}
          />
        </label>
        <label className="block text-sm font-semibold">
          <span className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
            {t.form.pin}
            <span className="text-xs font-normal text-[#6e6e73]">{t.form.pinHint}</span>
          </span>
          <input
            value={pin}
            onChange={(event) => setPin(event.target.value.replace(/\D/g, "").slice(0, 4))}
            placeholder={t.form.pinPlaceholder}
            inputMode="numeric"
            autoComplete="new-password"
            className={inputClass}
          />
        </label>
        {tournament.extraFields.map((field) => (
          <label key={field.id} className="block text-sm font-semibold">
            {field.label}
            {field.required ? <span className="ml-1 text-red">*</span> : null}
            {field.options ? (
              <select
                value={extras[field.id] ?? ""}
                onChange={(event) => updateExtra(field.id, event.target.value)}
                className={inputClass}
              >
                <option value="">{t.form.choose}</option>
                {field.options.map((option, index) => (
                  <option key={option} value={option}>
                    {optionLabel(tournament, field.id, option, index, locale, t.choices)}
                  </option>
                ))}
              </select>
            ) : field.multiline ? (
              <textarea
                value={extras[field.id] ?? ""}
                onChange={(event) => updateExtra(field.id, event.target.value)}
                placeholder={field.placeholder}
                rows={3}
                className={inputClass}
              />
            ) : (
              <input
                value={extras[field.id] ?? ""}
                onChange={(event) => updateExtra(field.id, event.target.value)}
                placeholder={field.placeholder}
                className={inputClass}
              />
            )}
          </label>
        ))}
        {divisions.length > 0 ? (
          <EntryPaymentFields
            divisions={divisions}
            info={paymentInfo}
            selected={selectedDivisions.filter((id) => !fullIds.includes(id) && !lockedIds.includes(id))}
            fullIds={fullIds}
            lockedIds={lockedIds}
            method={payMethod}
            payerName={payerName}
            onSelected={setSelectedDivisions}
            onMethod={setPayMethod}
            onPayer={setPayerName}
          />
        ) : null}
      </div>
      {error ? (
        <p className="mt-4 text-sm font-semibold text-red" role="alert">
          {error}
        </p>
      ) : null}
      <button type="submit" className={`relative z-20 mt-5 w-full ${primaryButtonClass}`}>
        {t.form.submit}
      </button>
    </form>
  );
}

function formatWhen(iso: string | undefined, locale: string) {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeStyle: "short" }).format(date);
}
