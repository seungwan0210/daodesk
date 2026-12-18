"use client";

import { useEffect, useState } from "react";
import { useLocale } from "@/components/useLocale";
import { useNow } from "@/components/useNow";
import { useSiteSettings } from "@/components/useSiteSettings";
import { catalogTournaments } from "@/lib/catalog";
import { inputClass } from "@/components/formStyles";
import { loadRoster, maskRosterValue, ROSTER_EVENT, type RosterField, type RosterPerson } from "@/lib/rosters";

export function ConfirmedRoster() {
  const { locale, t } = useLocale();
  const { settings } = useSiteSettings();
  const now = useNow();
  const tournaments = catalogTournaments(settings, locale, now).filter((item) => item.status !== "종료");
  const [tournamentId, setTournamentId] = useState("");
  const [people, setPeople] = useState<RosterPerson[]>([]);
  const [published, setPublished] = useState(false);
  const [fields, setFields] = useState<RosterField[]>(["division", "name"]);
  const [division, setDivision] = useState("전체");
  const [readyId, setReadyId] = useState<string | null>(null);

  useEffect(() => {
    const sync = () => {
      const roster = loadRoster(tournamentId);
      setPeople(roster.people);
      setPublished(roster.published);
      setFields(roster.fields);
      setReadyId(tournamentId);
    };
    sync();
    window.addEventListener(ROSTER_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(ROSTER_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, [tournamentId]);

  const visible = published ? people.filter((item) => item.division.trim() && item.name.trim()) : [];
  const divisions = [...new Set(visible.map((item) => item.division.trim()))];
  const active = divisions.includes(division) ? division : "전체";
  const filtered = active === "전체" ? visible : visible.filter((item) => item.division.trim() === active);

  return (
    <div className="mt-10">
      <label className="block text-sm">
        {t.roster.tournament}
        <select
          value={tournamentId}
          onChange={(event) => {
            setTournamentId(event.target.value);
            setDivision("전체");
          }}
          className={inputClass}
        >
          <option value="">{t.roster.choose}</option>
          {tournaments.map((item) => (
            <option key={item.id} value={item.id}>
              {item.title}
            </option>
          ))}
        </select>
      </label>
      {!tournamentId ? <p className="mt-6 text-sm text-[#8a8a8a]">{t.roster.pick}</p> : null}
      {tournamentId && readyId === tournamentId && !published ? (
        <p className="mt-6 text-sm text-[#8a8a8a]">{t.roster.unpublished}</p>
      ) : null}
      {tournamentId && readyId === tournamentId && published ? (
        <div className="mt-8">
          <div className="flex flex-wrap gap-2" role="tablist" aria-label={t.roster.division}>
            {["전체", ...divisions].map((item) => (
              <button
                key={item}
                type="button"
                role="tab"
                aria-selected={active === item}
                onClick={() => setDivision(item)}
                className={
                  active === item
                    ? "bg-[#111111] px-3 py-2 text-sm text-white"
                    : "border border-[#111111] px-3 py-2 text-sm text-[#111111] transition hover:bg-[#f7f7f7]"
                }
              >
                {item === "전체" ? t.roster.all : item}
              </button>
            ))}
          </div>
          <p className="mt-4 text-sm">
            {t.roster.confirmed.replace("{n}", String(visible.length))}
            {active !== "전체" ? <span className="text-[#8a8a8a]"> · {active} · {t.roster.confirmed.replace("{n}", String(filtered.length))}</span> : null}
          </p>
          {fields.length === 0 ? (
            <p className="mt-6 text-sm text-[#8a8a8a]">{t.roster.noneFields}</p>
          ) : filtered.length === 0 ? (
            <p className="mt-6 text-sm text-[#8a8a8a]">{t.roster.nonePeople}</p>
          ) : (
            <div className="mt-4 overflow-x-auto border-t border-[#eaeaea]">
              <div
                className="grid min-w-[28rem] gap-3 border-b border-[#eaeaea] py-3 text-[11px] tracking-[0.12em] text-[#8a8a8a]"
                style={{ gridTemplateColumns: `3rem repeat(${fields.length}, minmax(0, 1fr))` }}
              >
                <span>{t.roster.number}</span>
                {fields.map((field) => (
                  <span key={field}>{rosterName(field, t.roster)}</span>
                ))}
              </div>
              <ul>
                {filtered.map((person, index) => (
                  <li
                    key={person.id}
                    className="grid min-w-[28rem] gap-3 border-b border-[#eaeaea] py-3 text-sm"
                    style={{ gridTemplateColumns: `3rem repeat(${fields.length}, minmax(0, 1fr))` }}
                  >
                    <span className="tabular-nums text-[#8a8a8a]">{String(index + 1).padStart(2, "0")}</span>
                    {fields.map((field) => (
                      <span key={field} className={field === "name" ? "font-medium" : undefined}>
                        {maskRosterValue(field, personValue(person, field))}
                      </span>
                    ))}
                  </li>
                ))}
              </ul>
              <p className="mt-3 text-xs leading-5 text-[#8a8a8a]">{t.roster.masked}</p>
            </div>
          )}
        </div>
      ) : null}
    </div>
  );
}

function rosterName(field: RosterField, roster: { division: string; name: string; phone: string; card: string }) {
  if (field === "division") return roster.division;
  if (field === "name") return roster.name;
  if (field === "phone") return roster.phone;
  return roster.card;
}

function personValue(person: RosterPerson, field: RosterField) {
  if (field === "division") return person.division;
  if (field === "name") return person.name;
  if (field === "phone") return person.phone;
  return person.card;
}
