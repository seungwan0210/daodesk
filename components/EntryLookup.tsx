"use client";

import { useEffect, useState, type FormEvent } from "react";
import { ConfirmedRoster } from "@/components/ConfirmedRoster";
import { EntryContact } from "@/components/EntryContact";
import { PaymentReceipt } from "@/components/PaymentPanel";
import { inputClass, primaryButtonClass } from "@/components/formStyles";
import { useLocale } from "@/components/useLocale";
import { useNow } from "@/components/useNow";
import { useSiteSettings } from "@/components/useSiteSettings";
import { catalogTournaments } from "@/lib/catalog";
import { hashPassword } from "@/lib/community";
import { ENTRIES_EVENT, loadEntries } from "@/lib/entries";
import type { Entry, Tournament } from "@/types";

export function EntryLookup() {
  const { locale, t } = useLocale();
  const { settings } = useSiteSettings();
  const now = useNow();
  const [name, setName] = useState("");
  const [pin, setPin] = useState("");
  const [tournamentId, setTournamentId] = useState("");
  const [entries, setEntries] = useState<Entry[]>([]);
  const [query, setQuery] = useState<{ tournamentId: string; name: string; hash: string } | null>(null);
  const [message, setMessage] = useState("");
  const [tab, setTab] = useState<"mine" | "roster">("mine");
  const tournaments = catalogTournaments(settings, locale, now).filter((item) => item.status !== "종료");

  useEffect(() => {
    const sync = () => setEntries(loadEntries());
    sync();
    window.addEventListener(ENTRIES_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(ENTRIES_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!tournamentId) {
      setMessage(t.lookup.needTournament);
      setQuery(null);
      return;
    }
    if (!name.trim() || !/^\d{4}$/.test(pin)) {
      setMessage(t.lookup.needNamePin);
      setQuery(null);
      return;
    }
    setMessage("");
    setQuery({ tournamentId, name: name.trim(), hash: await hashPassword(pin) });
  }

  const matches = query
    ? entries.filter(
        (entry) =>
          entry.tournamentId === query.tournamentId &&
          entry.name.trim() === query.name &&
          entry.passwordHash === query.hash,
      )
    : null;

  return (
    <div className="mx-auto max-w-3xl py-8 sm:py-14">
      <h1 className="text-4xl font-medium tracking-tight">{t.lookup.title}</h1>
      <div className="mt-8 flex flex-wrap gap-2" role="tablist" aria-label={t.lookup.title}>
        {(
          [
            ["mine", t.lookup.mine],
            ["roster", t.lookup.roster],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={tab === id}
            onClick={() => setTab(id)}
            className={tab === id ? "btn-solid" : "btn-secondary"}
          >
            {label}
          </button>
        ))}
      </div>
      {tab === "roster" ? <ConfirmedRoster /> : null}
      {tab === "mine" ? (
      <>
      <form onSubmit={onSubmit} className="mt-10 max-w-xl">
        <label className="block text-sm">
          {t.lookup.tournament}
          <select value={tournamentId} onChange={(event) => setTournamentId(event.target.value)} className={inputClass}>
            <option value="">{t.lookup.choose}</option>
            {tournaments.map((item) => (
              <option key={item.id} value={item.id}>
                {item.title}
              </option>
            ))}
          </select>
        </label>
        <label className="mt-4 block text-sm">
          {t.lookup.name}
          <input value={name} onChange={(event) => setName(event.target.value)} className={inputClass} />
        </label>
        <label className="mt-4 block text-sm">
          {t.lookup.pin}
          <input
            value={pin}
            onChange={(event) => setPin(event.target.value.replace(/\D/g, "").slice(0, 4))}
            inputMode="numeric"
            autoComplete="off"
            placeholder={t.lookup.pinPlaceholder}
            className={inputClass}
          />
        </label>
        {message ? <p className="mt-4 text-sm">{message}</p> : null}
        <button type="submit" className={`mt-6 ${primaryButtonClass}`}>
          {t.lookup.check}
        </button>
      </form>
      {matches ? (
        <ul className="mt-10 divide-y divide-[#eaeaea] border-t border-[#eaeaea]">
          {matches.length === 0 ? <li className="py-6 text-sm text-[#8a8a8a]">{t.lookup.none}</li> : null}
          {matches.map((entry) => {
            const tournament = tournaments.find((item) => item.id === entry.tournamentId);
            return (
              <li key={entry.id} className="py-6 text-sm">
                <p className="text-lg font-medium">{entry.tournamentTitle}</p>
                <PublicFields
                  entry={entry}
                  tournament={tournament}
                  labels={{ ...t.lookup, divisions: t.pay.divisions, englishName: t.form.englishName, email: t.form.email }}
                />
                {entry.payment ? <PaymentReceipt payment={entry.payment} paid={entry.paid} /> : null}
              </li>
            );
          })}
        </ul>
      ) : null}
      </>
      ) : null}
      <EntryContact />
    </div>
  );
}

function PublicFields({ entry, tournament, labels }: { entry: Entry; tournament?: Tournament; labels: { name: string; card: string; phone: string; deposit: string; paid: string; unpaid: string; divisions: string; englishName: string; email: string } }) {
  const keys = tournament?.publicFields?.length ? tournament.publicFields : ["divisions", "name", "paid"];
  return (
    <dl className="mt-4 space-y-2">
      {keys.map((key) => {
        const row = fieldRow(entry, tournament, key, labels);
        if (!row) return null;
        return (
          <div key={key} className="flex justify-between gap-4 border-b border-[#eaeaea] pb-2">
            <dt className="text-[#8a8a8a]">{row.label}</dt>
            <dd>{row.value}</dd>
          </div>
        );
      })}
    </dl>
  );
}

function fieldRow(
  entry: Entry,
  tournament: Tournament | undefined,
  key: string,
  labels: { name: string; card: string; phone: string; deposit: string; paid: string; unpaid: string; divisions: string; englishName: string; email: string },
) {
  if (key === "divisions") {
    const value = entry.payment?.divisions.map((item) => item.label.trim()).filter(Boolean).join(", ");
    return { label: labels.divisions, value: value || "-" };
  }
  if (key === "name") return { label: labels.name, value: entry.name };
  if (key === "englishName") return { label: labels.englishName, value: entry.englishName || "-" };
  if (key === "email") return { label: labels.email, value: entry.email || "-" };
  if (key === "card") return { label: labels.card, value: entry.cardNumber || "-" };
  if (key === "phone") return { label: labels.phone, value: entry.phone };
  if (key === "paid") return { label: labels.deposit, value: entry.paid ? labels.paid : labels.unpaid };
  const extra = entry.extras.find((item) => item.fieldId === key);
  const label = tournament?.extraFields.find((item) => item.id === key)?.label ?? extra?.label;
  if (!extra || !label) return null;
  return { label, value: extra.value };
}
