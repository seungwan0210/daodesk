"use client";

import { useEffect, useState } from "react";
import { ghostButtonClass, inputClass, primaryButtonClass } from "@/components/formStyles";
import { useSiteSettings } from "@/components/useSiteSettings";
import { catalogTournaments } from "@/lib/catalog";
import { loadEntries } from "@/lib/entries";
import {
  appendRosterRows,
  loadRoster,
  parseRosterPaste,
  rosterFieldLabel,
  rosterFields,
  rosterRowsFromPaid,
  saveRoster,
  type RosterField,
  type RosterPerson,
  type TournamentRoster,
} from "@/lib/rosters";

const quietButton = ghostButtonClass;

export function RosterDesk({ tournamentId }: { tournamentId: string }) {
  const { settings } = useSiteSettings();
  const divisionNames = (catalogTournaments(settings, "ko").find((item) => item.id === tournamentId)?.divisions ?? [])
    .map((item) => item.label.trim())
    .filter(Boolean);
  const [roster, setRoster] = useState<TournamentRoster>({ tournamentId, published: false, fields: ["division", "name"], people: [] });
  const [paste, setPaste] = useState("");
  const [division, setDivision] = useState("");
  const [name, setName] = useState("");
  const [message, setMessage] = useState("");
  const [confirmClear, setConfirmClear] = useState(false);

  useEffect(() => {
    setRoster(loadRoster(tournamentId));
    const sync = (event: StorageEvent) => {
      if (event.key && event.key !== "darts-portal-rosters") return;
      setRoster(loadRoster(tournamentId));
    };
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, [tournamentId]);

  function commit(next: TournamentRoster, note: string) {
    saveRoster(next);
    setRoster(next);
    setMessage(note);
    setConfirmClear(false);
  }

  function updatePerson(id: string, patch: Partial<Pick<RosterPerson, "division" | "name" | "phone" | "card">>) {
    const next = { ...roster, people: roster.people.map((item) => (item.id === id ? { ...item, ...patch } : item)) };
    saveRoster(next);
    setRoster(next);
  }

  function importPaid() {
    const rows = rosterRowsFromPaid(loadEntries().filter((entry) => entry.tournamentId === tournamentId && entry.paid));
    const next = appendRosterRows(roster.people, rows);
    if (rows.length === 0) {
      setMessage("입금 완료된 엔트리가 없습니다.");
      return;
    }
    if (next.added === 0) {
      setMessage("새로 넣을 이름이 없습니다. 같은 참가 부문과 이름은 이미 명단에 있습니다.");
      return;
    }
    const filled = next.filled > 0 ? ` 비어 있던 연락처 ${next.filled}건을 채웠습니다.` : "";
    commit({ ...roster, people: next.people }, `${next.added}명을 불러왔습니다. 같은 참가 부문과 이름은 건너뛰었습니다.${filled}`);
  }

  function applyPaste() {
    const parsed = parseRosterPaste(paste);
    if (parsed.people.length === 0) {
      setMessage(parsed.skipped > 0 ? "참가 부문과 이름이 나뉜 줄을 찾지 못했습니다." : "붙여 넣을 명단이 없습니다.");
      return;
    }
    const next = appendRosterRows(roster.people, parsed.people);
    commit(
      { ...roster, people: next.people },
      `${next.added}명을 넣었습니다.${parsed.skipped > 0 ? ` 형식이 다른 ${parsed.skipped}줄은 건너뛰었습니다.` : ""}`,
    );
    setPaste("");
  }

  function toggleField(field: RosterField) {
    const picked = roster.fields.includes(field) ? roster.fields.filter((item) => item !== field) : [...roster.fields, field];
    const fields = rosterFields.filter((item) => picked.includes(item));
    commit({ ...roster, fields }, "공개 항목을 저장했습니다.");
  }

  function addOne() {
    if (!division.trim() || !name.trim()) {
      setMessage("참가 부문과 이름을 입력해 주세요.");
      return;
    }
    const next = appendRosterRows(roster.people, [{ division: division.trim(), name: name.trim() }]);
    if (next.added === 0) {
      setMessage("같은 참가 부문과 이름이 이미 있습니다.");
      return;
    }
    commit({ ...roster, people: next.people }, "1명을 추가했습니다.");
    setDivision("");
    setName("");
  }

  return (
    <div className="mt-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border border-[#eaeaea] bg-[#f7f7f7] px-4 py-4">
        <div>
          <p className="text-sm font-medium">방문자 공개</p>
          <p className="mt-1 text-xs leading-5 text-[#8a8a8a]">
            켜면 아래에서 고른 항목만 전체 확정 명단에 나옵니다. 이름, 연락처, 카드번호는 별표로 일부만 보이고, 비밀번호로 본인 확인을 하면 가리지 않습니다.
          </p>
        </div>
        <button
          type="button"
          aria-pressed={roster.published}
          className={roster.published ? primaryButtonClass : quietButton}
          onClick={() => commit({ ...roster, published: !roster.published }, roster.published ? "명단을 숨겼습니다." : "명단을 공개했습니다.")}
        >
          {roster.published ? "공개 ON" : "공개 OFF"}
        </button>
      </div>
      <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="공개 항목">
        {rosterFields.map((field) => {
          const on = roster.fields.includes(field);
          return (
            <button
              key={field}
              type="button"
              aria-pressed={on}
              className={on ? "bg-[#111111] px-3 py-2 text-sm text-white" : quietButton}
              onClick={() => toggleField(field)}
            >
              {rosterFieldLabel[field]}
            </button>
          );
        })}
      </div>

      <section className="mt-8">
        <h3 className="text-sm font-medium">입금완료자 불러오기</h3>
        <p className="mt-2 text-xs leading-5 text-[#8a8a8a]">이 대회 엔트리 중 입금 완료만 가져옵니다. 부문이 여러 개면 부문마다 한 줄로 들어갑니다.</p>
        <button type="button" className={`mt-4 ${quietButton}`} onClick={importPaid}>
          입금완료자 불러오기
        </button>
      </section>

      <section className="mt-8">
        <h3 className="text-sm font-medium">시트·엑셀 붙여넣기</h3>
        <p className="mt-2 text-xs leading-5 text-[#8a8a8a]">
          한 줄에 참가 부문과 이름을 탭 또는 쉼표로 나눕니다. 엑셀에서 두 칸을 복사하면 그대로 붙습니다. 적용하면 아래 목록에 추가됩니다.
        </p>
        <textarea
          value={paste}
          onChange={(event) => setPaste(event.target.value)}
          rows={6}
          placeholder={"Day 1 싱글\t홍길동\nDay 2 더블즈,김다트"}
          className={inputClass}
        />
        <button type="button" className={`mt-4 ${primaryButtonClass}`} onClick={applyPaste}>
          명단 적용
        </button>
      </section>

      <section className="mt-10">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h3 className="text-sm font-medium">확정 {roster.people.length}명</h3>
          {confirmClear ? (
            <button type="button" className="bg-[#111111] px-3 py-2 text-xs tracking-[0.12em] text-white" onClick={() => commit({ ...roster, people: [] }, "명단을 비웠습니다.")}>
              정말 비우기
            </button>
          ) : (
            <button type="button" className={quietButton} onClick={() => setConfirmClear(true)} disabled={roster.people.length === 0}>
              명단 전체 비우기
            </button>
          )}
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-[minmax(0,0.8fr)_minmax(0,1fr)_auto]">
          <label className="block text-sm">
            참가 부문
            {divisionNames.length > 0 ? (
              <select value={division} onChange={(event) => setDivision(event.target.value)} className={inputClass}>
                <option value="">선택</option>
                {divisionNames.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            ) : (
              <input value={division} onChange={(event) => setDivision(event.target.value)} placeholder="참가 부문을 먼저 만들어 주세요" className={inputClass} />
            )}
          </label>
          <label className="block text-sm">
            참가자명
            <input value={name} onChange={(event) => setName(event.target.value)} placeholder="홍길동" className={inputClass} />
          </label>
          <button type="button" className={`sm:mb-0.5 sm:self-end ${quietButton}`} onClick={addOne}>
            추가
          </button>
        </div>
        {message ? <p className="mt-4 text-sm">{message}</p> : null}
        <ul className="mt-4 border-t border-[#eaeaea]">
          {roster.people.length === 0 ? <li className="py-6 text-sm text-[#8a8a8a]">등록된 확정 명단이 없습니다.</li> : null}
          {roster.people.map((person, index) => (
            <li key={person.id} className="grid items-end gap-3 border-b border-[#eaeaea] py-4 sm:grid-cols-2 lg:grid-cols-[2.5rem_repeat(4,minmax(0,1fr))_auto]">
              <span className="text-sm tabular-nums text-[#8a8a8a]">{String(index + 1).padStart(2, "0")}</span>
              <label className="block text-xs text-[#8a8a8a]">
                참가 부문
                {divisionNames.length > 0 ? (
                  <select value={person.division} onChange={(event) => updatePerson(person.id, { division: event.target.value })} className={inputClass}>
                    {person.division && !divisionNames.includes(person.division) ? <option value={person.division}>{person.division}</option> : null}
                    {divisionNames.map((item) => (
                      <option key={item} value={item}>
                        {item}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input value={person.division} onChange={(event) => updatePerson(person.id, { division: event.target.value })} className={inputClass} />
                )}
              </label>
              <label className="block text-xs text-[#8a8a8a]">
                참가자명
                <input value={person.name} onChange={(event) => updatePerson(person.id, { name: event.target.value })} className={inputClass} />
              </label>
              <label className="block text-xs text-[#8a8a8a]">
                연락처
                <input value={person.phone} onChange={(event) => updatePerson(person.id, { phone: event.target.value })} className={inputClass} />
              </label>
              <label className="block text-xs text-[#8a8a8a]">
                카드번호
                <input value={person.card} onChange={(event) => updatePerson(person.id, { card: event.target.value })} inputMode="numeric" className={inputClass} />
              </label>
              <button
                type="button"
                className="text-xs underline"
                onClick={() => commit({ ...roster, people: roster.people.filter((item) => item.id !== person.id) }, "한 명을 뺐습니다.")}
              >
                삭제
              </button>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
