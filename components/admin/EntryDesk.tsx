"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ghostButtonClass, inputClass, primaryButtonClass } from "@/components/formStyles";
import { formatMoney } from "@/lib/payment";
import { useNotice } from "@/components/useNotice";
import { useNow } from "@/components/useNow";
import { useSiteSettings } from "@/components/useSiteSettings";
import { catalogTournaments } from "@/lib/catalog";
import { ENTRIES_EVENT, loadEntries } from "@/lib/entries";
import { hashPassword } from "@/lib/community";
import { removeEntry, resetEntries, saveEntry, sheetResultText, togglePayment } from "@/lib/entryService";
import { formatDateTime } from "@/lib/format";
import { downloadCsv, toSheetText } from "@/lib/sheet";
import { loadSiteSettings, saveSiteSettings } from "@/lib/site-settings";
import type { Entry, EntryExtra, Tournament } from "@/types";

type PayFilter = "all" | "paid" | "unpaid";

export function EntryDesk({ lockedTournamentId }: { lockedTournamentId?: string }) {
  const [entries, setEntries] = useState<Entry[]>([]);
  const [ready, setReady] = useState(false);
  const [query, setQuery] = useState("");
  const [tournamentId, setTournamentId] = useState(lockedTournamentId ?? "all");
  const [payFilter, setPayFilter] = useState<PayFilter>("all");
  const [pendingDelete, setPendingDelete] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [editing, setEditing] = useState<EntryDraft | null>(null);
  const [sheetUrl, setSheetUrl] = useState("");
  const [page, setPage] = useState(1);
  const { notify, node } = useNotice();
  const { settings } = useSiteSettings();
  const now = useNow();
  const tournaments = catalogTournaments(settings, "ko", now);

  useEffect(() => {
    const sync = () => setEntries(loadEntries());
    sync();
    setSheetUrl(loadSiteSettingsUrl());
    setReady(true);
    window.addEventListener(ENTRIES_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(ENTRIES_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  useEffect(() => {
    if (lockedTournamentId) setTournamentId(lockedTournamentId);
  }, [lockedTournamentId]);

  const needle = query.trim().toLowerCase();
  const matchesSearch = (entry: Entry) => {
    if (!needle) return true;
    const haystack = [
      entry.name,
      entry.phone,
      entry.tournamentTitle,
      entry.payment?.payerName ?? "",
      entry.payment ? String(entry.payment.amount) : "",
      ...entry.extras.map((extra) => `${extra.label} ${extra.value}`),
    ]
      .join(" ")
      .toLowerCase();
    return haystack.includes(needle);
  };
  const tournamentOk = (entry: Entry) =>
    tournamentId === "all" || entry.tournamentId === tournamentId;

  useEffect(() => {
    setPage(1);
  }, [query, tournamentId, payFilter]);

  const filtered = entries.filter(
    (entry) =>
      tournamentOk(entry) &&
      (payFilter === "all" || (payFilter === "paid" ? entry.paid : !entry.paid)) &&
      matchesSearch(entry),
  );
  const paid = entries.filter(
    (entry) => entry.paid && tournamentOk(entry) && matchesSearch(entry),
  );
  const paidGroups = {
    known: tournaments
      .map((tournament) => ({
        id: tournament.id,
        title: tournament.title,
        people: paid.filter((entry) => entry.tournamentId === tournament.id),
      }))
      .filter((group) => group.people.length > 0),
    unknown: paid.filter(
      (entry) => !tournaments.some((item) => item.id === entry.tournamentId),
    ),
    total: paid.length,
  };

  const pageSize = 30;
  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(page, pageCount);
  const pageItems = filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  const payOptions: { id: PayFilter; label: string }[] = [
    { id: "all", label: "전체" },
    { id: "unpaid", label: "입금 대기" },
    { id: "paid", label: "입금 완료" },
  ];

  return (
    <>
      <section>
        <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-lg font-black">
              {lockedTournamentId ? "이 대회 엔트리" : "엔트리 접수 내역"}
            </h2>
            <p className="text-sm text-muted">
              {ready
                ? lockedTournamentId
                  ? `${filtered.length}건`
                  : `${filtered.length}건 표시 / 전체 ${entries.length}건`
                : "불러오는 중"}
            </p>
          </div>
          {lockedTournamentId ? null : confirmReset ? (
            <div className="flex gap-2">
              <button
                type="button"
                className="rounded-full bg-red px-3 py-1.5 text-sm font-bold text-white"
                onClick={() => {
                  void resetEntries().then(({ entries: next, sheet }) => {
                    setEntries(next);
                    setConfirmReset(false);
                    setPendingDelete(null);
                    notify(sheetResultText(sheet));
                  });
                }}
              >
                전체 삭제
              </button>
              <button
                type="button"
                className={ghostButtonClass}
                onClick={() => setConfirmReset(false)}
              >
                취소
              </button>
            </div>
          ) : (
            <button
              type="button"
              className={ghostButtonClass}
              disabled={entries.length === 0}
              onClick={() => setConfirmReset(true)}
            >
              접수 내역 초기화
            </button>
          )}
        </div>

        {lockedTournamentId ? null : (
          <SheetUrlField
            value={sheetUrl}
            onChange={setSheetUrl}
            onSave={() => {
              const url = sheetUrl.trim();
              if (url && !/^https:\/\//i.test(url)) {
                notify("시트 주소는 https로 시작해야 합니다.");
                return;
              }
              saveSiteSettings({ sheetWebhookUrl: url });
              setSheetUrl(loadSiteSettingsUrl());
              notify(
                url
                  ? "시트 주소를 이 브라우저에 저장했습니다. 이후 신청은 이 주소로 보내기를 시도합니다. 시트 응답은 확인할 수 없습니다."
                  : "시트 주소를 지웠습니다. 이후 접수는 이 브라우저에만 저장됩니다.",
              );
            }}
          />
        )}
        <div className={lockedTournamentId ? "mb-4" : "mb-4 grid gap-3 lg:grid-cols-[1fr_220px]"}>
          <label className="block text-sm font-semibold">
            검색
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="이름, 연락처, 대회, 추가 항목"
              className={inputClass}
            />
          </label>
          {lockedTournamentId ? (
            <p className="mt-3 text-xs leading-5 text-[#8a8a8a]">이 대회의 접수만 봅니다.</p>
          ) : (
            <label className="block text-sm font-semibold">
              대회
              <select
                value={tournamentId}
                onChange={(event) => setTournamentId(event.target.value)}
                className={inputClass}
              >
                <option value="all">전체 대회</option>
                {tournaments.map((tournament) => (
                  <option key={tournament.id} value={tournament.id}>
                    {tournament.title}
                  </option>
                ))}
              </select>
            </label>
          )}
        </div>
        <div className="mb-4 flex flex-wrap gap-3 text-xs">
          <button
            type="button"
            className="underline"
            onClick={() => {
              downloadCsv(filtered);
              notify("CSV 파일을 내려받았습니다.");
            }}
          >
            CSV 내보내기
          </button>
          <button
            type="button"
            className="underline"
            onClick={() => {
              navigator.clipboard.writeText(toSheetText(filtered)).then(
                () => notify("시트에 붙여 넣을 수 있게 복사했습니다."),
                () => notify("복사하지 못했습니다."),
              );
            }}
          >
            시트용 복사
          </button>
          {node}
        </div>
        <div className="mb-4 flex flex-wrap gap-2">
          {payOptions.map((option) => (
            <button
              key={option.id}
              type="button"
              onClick={() => setPayFilter(option.id)}
              className={`rounded-full border-2 px-3 py-1 text-sm font-bold ${
                payFilter === option.id
                  ? "border-[#111111] bg-[#111111] text-white"
                  : "border-line text-foam"
              }`}
            >
              {option.label}
            </button>
          ))}
        </div>

        {!ready ? null : entries.length === 0 ? (
          <div className="rounded-2xl border-2 border-dashed border-line px-5 py-8 text-sm leading-6 text-muted">
            아직 접수된 엔트리가 없습니다.{" "}
            <Link href="/tournaments" className="font-bold text-clay underline">
              대회 카드
            </Link>
            에서 신청해 보세요.
          </div>
        ) : filtered.length === 0 ? (
          <p className="rounded-2xl border-2 border-dashed border-line px-5 py-8 text-sm text-muted">
            조건에 맞는 접수가 없습니다.
          </p>
        ) : (
          <>
          <p className="mb-3 text-xs leading-5 text-[#8a8a8a]">
            한 화면에 30명씩 보여 줍니다. 100명, 200명이 되어도 대회와 입금 상태로 나누고 페이지를 넘기면 됩니다. CSV와 시트에는 지금 걸러진 명단 전체가 나갑니다.
          </p>
          <ul className="divide-y divide-[#eaeaea] border-y border-[#eaeaea]">
            {pageItems.map((entry, index) => (
              <li key={entry.id} className="py-4">
                {editing?.id === entry.id ? (
                  <EntryEditor
                    draft={editing}
                    onChange={setEditing}
                    onCancel={() => setEditing(null)}
                    onSave={async () => {
                      const message = validateDraft(editing);
                      if (message) {
                        notify(message);
                        return;
                      }
                      const passwordHash = /^\d{4}$/.test(editing.pin) ? await hashPassword(editing.pin) : undefined;
                      const saved = await saveEntry(entry.id, {
                        name: editing.name,
                        englishName: editing.englishName,
                        phone: editing.phone,
                        email: editing.email,
                        cardNumber: editing.cardNumber.replace(/\D/g, ""),
                        paid: editing.paid,
                        extras: editing.extras,
                        passwordHash,
                      });
                      setEntries(saved.entries);
                      setEditing(null);
                      notify(
                        `${editing.pin ? `저장했습니다. 새 비밀번호는 ${editing.pin}입니다. 참가자에게 이 번호를 알려 주세요.` : "참가자 정보를 수정했습니다."} ${sheetResultText(saved.sheet)}`,
                      );
                    }}
                  />
                ) : (
                  <EntrySummary
                    no={orderNo((currentPage - 1) * pageSize + index, filtered.length)}
                    entry={entry}
                    onPaid={() => {
                      void togglePayment(entry.id, !entry.paid).then(({ entries: next, sheet }) => {
                        setEntries(next);
                        notify(sheetResultText(sheet));
                      });
                    }}
                  />
                )}
                {editing?.id === entry.id || entry.extras.length === 0 ? null : (
                  <dl className="mt-3 grid gap-2 sm:grid-cols-2">
                    {entry.extras.map((extra) => (
                      <div key={extra.fieldId} className="text-sm">
                        <dt className="text-muted">{extra.label}</dt>
                        <dd className="font-semibold">{extra.value}</dd>
                      </div>
                    ))}
                  </dl>
                )}
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs text-muted">
                    접수 {formatDateTime(entry.createdAt)}
                    {entry.paid ? " · 입금 완료" : " · 입금 대기"}
                  </p>
                  <div className="flex gap-3">
                    {editing?.id === entry.id ? null : (
                      <button
                        type="button"
                        className="text-xs underline"
                        onClick={() => {
                          setPendingDelete(null);
                          setEditing(draftFrom(entry, tournaments));
                        }}
                      >
                        수정
                      </button>
                    )}
                    {pendingDelete === entry.id ? (
                      <button
                        type="button"
                        className="text-xs underline"
                        onClick={() => {
                          void removeEntry(entry.id).then(({ entries: next, sheet }) => {
                            setEntries(next);
                            setPendingDelete(null);
                            setEditing(null);
                            notify(sheetResultText(sheet));
                          });
                        }}
                      >
                        정말 삭제
                      </button>
                    ) : (
                      <button type="button" className="text-xs underline" onClick={() => setPendingDelete(entry.id)}>
                        삭제
                      </button>
                    )}
                  </div>
                </div>
              </li>
            ))}
          </ul>
          <PageBar page={currentPage} pageCount={pageCount} onPage={setPage} />
          </>
        )}
      </section>

      <section className="mt-10">
        <div className="mb-3">
          <h2 className="text-lg font-black">입금 완료자 명단</h2>
          <p className="text-sm text-muted">
            입금 확인된 참가자 {ready ? `${paidGroups.total}명` : ""}. 검색과 대회 필터가
            여기에도 적용됩니다.
          </p>
        </div>
        {!ready || paidGroups.total === 0 ? (
          <p className="rounded-2xl border-2 border-dashed border-line px-5 py-8 text-sm text-muted">
            입금 확인된 참가자가 없습니다.
          </p>
        ) : (
          <div className="space-y-3">
            {paidGroups.known.map((group) => (
              <article key={group.id} className="rounded-2xl border-2 border-line bg-card p-4">
                <h3 className="font-black">{group.title}</h3>
                <ul className="mt-3 divide-y divide-[#eaeaea]">
                  {group.people.map((person, index) => (
                    <li key={person.id} className="flex justify-between gap-4 py-2 text-sm">
                      <span className="flex gap-3">
                        <span className="tabular-nums text-[#8a8a8a]">{orderNo(index, group.people.length)}</span>
                        <span>{person.name}</span>
                      </span>
                      <span className="text-[#8a8a8a]">{person.phone}</span>
                    </li>
                  ))}
                </ul>
              </article>
            ))}
            {paidGroups.unknown.length > 0 ? (
              <article className="rounded-2xl border-2 border-line bg-card p-4">
                <h3 className="font-black">기타 대회</h3>
                <ul className="mt-3 flex flex-wrap gap-2">
                  {paidGroups.unknown.map((person, index) => (
                    <li key={person.id} className="rounded-full border-2 border-line px-3 py-1 text-sm">
                      {orderNo(index, paidGroups.unknown.length)} {person.name} ({person.tournamentTitle})
                    </li>
                  ))}
                </ul>
              </article>
            ) : null}
          </div>
        )}
      </section>
    </>
  );
}

type EntryDraft = {
  id: string;
  name: string;
  englishName: string;
  phone: string;
  email: string;
  cardNumber: string;
  pin: string;
  paid: boolean;
  extras: EntryExtra[];
};

function PageBar({ page, pageCount, onPage }: { page: number; pageCount: number; onPage: (page: number) => void }) {
  if (pageCount <= 1) return null;
  return (
    <div className="mt-4 flex items-center justify-between text-sm">
      <button type="button" className={ghostButtonClass} disabled={page <= 1} onClick={() => onPage(page - 1)}>
        이전
      </button>
      <p className="tracking-[0.12em] text-[#8a8a8a]">
        {page} / {pageCount}
      </p>
      <button type="button" className={ghostButtonClass} disabled={page >= pageCount} onClick={() => onPage(page + 1)}>
        다음
      </button>
    </div>
  );
}

function loadSiteSettingsUrl() {
  return loadSiteSettings().sheetWebhookUrl;
}

function draftFrom(entry: Entry, tournaments: Tournament[]): EntryDraft {
  const tournament = tournaments.find((item) => item.id === entry.tournamentId);
  const fields = tournament?.extraFields ?? [];
  const extras =
    fields.length > 0
      ? fields.map((field) => ({
          fieldId: field.id,
          label: field.label,
          value: entry.extras.find((item) => item.fieldId === field.id)?.value ?? "",
        }))
      : entry.extras.map((item) => ({ ...item }));
  return {
    id: entry.id,
    name: entry.name,
    englishName: entry.englishName ?? "",
    phone: entry.phone,
    email: entry.email ?? "",
    cardNumber: entry.cardNumber ?? "",
    pin: "",
    paid: entry.paid,
    extras,
  };
}

function orderNo(index: number, total: number) {
  const width = total >= 100 ? 3 : 2;
  return String(index + 1).padStart(width, "0");
}

function makePin() {
  const bytes = new Uint8Array(4);
  crypto.getRandomValues(bytes);
  return [...bytes].map((byte) => String(byte % 10)).join("");
}

function validateDraft(draft: EntryDraft) {
  if (!draft.name.trim()) return "이름을 입력해 주세요.";
  if (!draft.englishName.trim()) return "영문명을 입력해 주세요.";
  if (!/^[\d\-+()\s]{8,20}$/.test(draft.phone.trim())) return "연락처를 숫자 위주로 8자 이상 입력해 주세요.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(draft.email.trim())) return "이메일 주소를 입력해 주세요.";
  if (draft.cardNumber.replace(/\D/g, "").length !== 16) return "카드번호 16자리를 입력해 주세요.";
  if (draft.pin && !/^\d{4}$/.test(draft.pin)) return "비밀번호는 숫자 4자리로 입력해 주세요.";
  return "";
}

function EntrySummary({ no, entry, onPaid }: { no: string; entry: Entry; onPaid: () => void }) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div className="flex gap-3">
        <span className="text-sm tabular-nums text-[#8a8a8a]">{no}</span>
        <div>
        <p className="text-xs font-black text-clay">{entry.tournamentTitle}</p>
        <h3 className="mt-1 text-lg font-black">
          {entry.name}
          {entry.entryLang ? <span className="ml-2 text-[10px] tracking-[0.14em] text-[#8a8a8a]">{entry.entryLang.toUpperCase()}</span> : null}
        </h3>
        <p className="text-sm text-muted">{entry.englishName || "영문명 없음"}</p>
        <p className="text-sm text-muted">{entry.phone}</p>
        <p className="text-sm text-muted">{entry.email || "이메일 없음"}</p>
        {entry.payment ? (
          <p className="mt-1 text-sm">
            {entry.payment.method === "paypal" ? "PayPal" : "계좌이체"} · {formatMoney(entry.payment.currency, entry.payment.amount)} · {entry.payment.payerName}
          </p>
        ) : null}
        {entry.cardNumber ? <p className="text-sm text-muted">카드 {entry.cardNumber}</p> : null}
        </div>
      </div>
      <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border-2 border-line px-3 py-2 text-sm font-bold">
        <input type="checkbox" className="h-4 w-4 accent-amber" checked={entry.paid} onChange={onPaid} />
        입금 확인
      </label>
    </div>
  );
}

function EntryEditor({
  draft,
  onChange,
  onCancel,
  onSave,
}: {
  draft: EntryDraft;
  onChange: (draft: EntryDraft) => void;
  onCancel: () => void;
  onSave: () => void;
}) {
  return (
    <div className="space-y-3">
      <label className="block text-sm">
        이름
        <input value={draft.name} onChange={(event) => onChange({ ...draft, name: event.target.value })} className={inputClass} />
      </label>
      <label className="block text-sm">
        영문명
        <input value={draft.englishName} onChange={(event) => onChange({ ...draft, englishName: event.target.value })} className={inputClass} />
      </label>
      <label className="block text-sm">
        연락처
        <input value={draft.phone} onChange={(event) => onChange({ ...draft, phone: event.target.value })} className={inputClass} />
      </label>
      <label className="block text-sm">
        이메일
        <input value={draft.email} onChange={(event) => onChange({ ...draft, email: event.target.value })} inputMode="email" className={inputClass} />
      </label>
      <label className="block text-sm">
        비밀번호 다시 정하기
        <input
          value={draft.pin}
          onChange={(event) => onChange({ ...draft, pin: event.target.value.replace(/\D/g, "").slice(0, 4) })}
          placeholder="비우면 기존 비밀번호 유지"
          inputMode="numeric"
          className={inputClass}
        />
      </label>
      <p className="text-xs leading-5 text-[#8a8a8a]">
        신청할 때 넣은 비밀번호는 저장되지 않아 다시 보여줄 수 없습니다. 새 4자리를 만든 뒤 저장하면 그 번호로 참가 확인이 됩니다. 이름, 영문명, 연락처, 이메일, 카드번호는 이 화면에서 그대로 볼 수 있습니다.
      </p>
      <button type="button" className={ghostButtonClass} onClick={() => onChange({ ...draft, pin: makePin() })}>
        임시 비밀번호 만들기
      </button>
      {draft.pin ? <p className="text-sm">알려 줄 번호 {draft.pin}. 저장해야 적용됩니다.</p> : null}
      <label className="block text-sm">
        카드번호
        <input
          value={draft.cardNumber}
          onChange={(event) => onChange({ ...draft, cardNumber: event.target.value })}
          inputMode="numeric"
          className={inputClass}
        />
      </label>
      {draft.extras.map((extra, index) => (
        <label key={extra.fieldId} className="block text-sm">
          {extra.label}
          <input
            value={extra.value}
            onChange={(event) =>
              onChange({
                ...draft,
                extras: draft.extras.map((item, itemIndex) =>
                  itemIndex === index ? { ...item, value: event.target.value } : item,
                ),
              })
            }
            className={inputClass}
          />
        </label>
      ))}
      <label className="inline-flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          className="h-4 w-4"
          checked={draft.paid}
          onChange={(event) => onChange({ ...draft, paid: event.target.checked })}
        />
        입금 확인
      </label>
      <div className="flex gap-3">
        <button type="button" className={primaryButtonClass} onClick={onSave}>
          저장
        </button>
        <button type="button" className={ghostButtonClass} onClick={onCancel}>
          취소
        </button>
      </div>
    </div>
  );
}

function SheetUrlField({
  value,
  onChange,
  onSave,
}: {
  value: string;
  onChange: (value: string) => void;
  onSave: () => void;
}) {
  return (
    <div className="mb-6 border-b border-[#eaeaea] pb-6">
      <label className="block text-sm">
        Google 시트 웹 앱 주소
        <input
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder="https://script.google.com/macros/s/..."
          className={inputClass}
        />
      </label>
      <p className="mt-2 text-xs leading-5 text-[#8a8a8a]">
        접수는 먼저 이 브라우저에 저장됩니다. 주소를 저장하면 신청, 수정, 삭제, 입금 체크를 시트로 보내기를 시도합니다. 브라우저가 시트 응답을 읽지 못하므로, 도착 여부는 시트에서 확인하세요. 화면은 30명씩 넘기고, 시트와 CSV는 걸러진 명단 전체를 받습니다. 비우면 이 브라우저에만 저장됩니다.
      </p>
      <button type="button" className={`mt-4 ${ghostButtonClass}`} onClick={onSave}>
        시트 주소 저장
      </button>
    </div>
  );
}
