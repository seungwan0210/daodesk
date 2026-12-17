"use client";

import { useEffect, useState } from "react";
import { ghostButtonClass, inputClass, primaryButtonClass } from "@/components/formStyles";
import { tournaments } from "@/data/tournaments";
import {
  NOTICES_EVENT,
  hasCustomNotice,
  resetNotice,
  resolveNotice,
  saveNotice,
} from "@/lib/notices";

export function NoticeEditor() {
  const [tournamentId, setTournamentId] = useState(tournaments[0]?.id ?? "");
  const [text, setText] = useState("");
  const [custom, setCustom] = useState(false);
  const [saved, setSaved] = useState(false);

  const tournament = tournaments.find((item) => item.id === tournamentId);

  useEffect(() => {
    if (!tournament) return;
    const sync = () => {
      setText(resolveNotice(tournament.id, tournament.notice));
      setCustom(hasCustomNotice(tournament.id));
    };
    sync();
    window.addEventListener(NOTICES_EVENT, sync);
    return () => window.removeEventListener(NOTICES_EVENT, sync);
  }, [tournament]);

  if (!tournament) return null;

  return (
    <section className="mt-10 rounded-2xl border-2 border-line bg-card p-5">
      <h2 className="text-lg font-black">대회 안내 문구</h2>
      <p className="mt-1 text-sm leading-6 text-muted">
        저장하면 해당 대회 신청 창의 안내가 바뀝니다. 이 브라우저에만 저장됩니다.
      </p>
      <label className="mt-4 block text-sm font-semibold">
        대회
        <select
          value={tournamentId}
          onChange={(event) => {
            setTournamentId(event.target.value);
            setSaved(false);
          }}
          className={inputClass}
        >
          {tournaments.map((item) => (
            <option key={item.id} value={item.id}>
              {item.title}
            </option>
          ))}
        </select>
      </label>
      <label className="mt-4 block text-sm font-semibold">
        안내 문구
        <textarea
          value={text}
          onChange={(event) => {
            setText(event.target.value);
            setSaved(false);
          }}
          rows={4}
          className={inputClass}
        />
      </label>
      <p className="mt-2 text-xs text-muted">
        {custom ? "직접 수정한 문구입니다." : "기본 문구입니다."}
      </p>
      <div className="mt-4 flex flex-wrap gap-2">
        <button
          type="button"
          className={primaryButtonClass}
          onClick={() => {
            saveNotice(tournament.id, text);
            setSaved(true);
          }}
        >
          안내 저장
        </button>
        <button
          type="button"
          className={ghostButtonClass}
          onClick={() => {
            resetNotice(tournament.id);
            setText(tournament.notice);
            setSaved(false);
          }}
        >
          기본 문구로
        </button>
      </div>
      {saved ? <p className="mt-3 text-sm font-bold text-blue">신청 창에 반영했습니다.</p> : null}
    </section>
  );
}
