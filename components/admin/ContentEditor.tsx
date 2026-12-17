"use client";

import { useEffect, useState } from "react";
import { ghostButtonClass, inputClass, primaryButtonClass } from "@/components/formStyles";
import { newsPosts } from "@/data/news";
import { tournaments } from "@/data/tournaments";
import { venues } from "@/data/venues";
import {
  applyNewsOverrides,
  applyTournamentOverrides,
  applyVenueOverrides,
  loadSiteSettings,
  saveSiteSettings,
  type NewsPatch,
  type TournamentPatch,
  type VenuePatch,
} from "@/lib/site-settings";
import type { NewsCategory, TournamentStatus } from "@/types";

type Kind = "tournament" | "venue" | "news";

export function ContentEditor() {
  const [kind, setKind] = useState<Kind>("tournament");
  const [selectedId, setSelectedId] = useState(tournaments[0]?.id ?? "");
  const [message, setMessage] = useState("");

  const options =
    kind === "tournament" ? tournaments : kind === "venue" ? venues : newsPosts;

  useEffect(() => {
    const first = options[0]?.id ?? "";
    if (!options.some((item) => item.id === selectedId)) setSelectedId(first);
  }, [kind, options, selectedId]);

  return (
    <section className="mb-10 rounded-2xl border-2 border-line bg-card p-5">
      <h2 className="text-lg font-black">메인 콘텐츠 수정</h2>
      <p className="mt-1 text-sm leading-6 text-muted">
        대회 카드, 업장 카드, 샘플 소식의 보이는 문구를 고칩니다. 저장하면 해당 화면에 바로
        반영되고, 원문으로를 누르면 파일에 있는 샘플로 돌아갑니다.
      </p>
      <div className="mt-4 flex flex-wrap gap-2">
        {(
          [
            ["tournament", "대회"],
            ["venue", "업장"],
            ["news", "소식"],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => {
              setKind(id);
              setMessage("");
            }}
            className={`rounded-full border-2 px-3 py-1.5 text-sm font-bold ${
              kind === id ? "border-amber bg-amber text-ink" : "border-line"
            }`}
          >
            {label}
          </button>
        ))}
      </div>
      <label className="mt-4 block text-sm font-semibold">
        항목
        <select
          value={selectedId}
          onChange={(event) => {
            setSelectedId(event.target.value);
            setMessage("");
          }}
          className={inputClass}
        >
          {options.map((item) => (
            <option key={item.id} value={item.id}>
              {"title" in item ? item.title : item.name}
            </option>
          ))}
        </select>
      </label>
      {kind === "tournament" ? (
        <TournamentFields
          id={selectedId}
          onSaved={() => setMessage("대회 카드를 갱신했습니다.")}
        />
      ) : null}
      {kind === "venue" ? (
        <VenueFields id={selectedId} onSaved={() => setMessage("업장 카드를 갱신했습니다.")} />
      ) : null}
      {kind === "news" ? (
        <NewsFields id={selectedId} onSaved={() => setMessage("소식 내용을 갱신했습니다.")} />
      ) : null}
      {message ? <p className="mt-3 text-sm font-semibold text-blue">{message}</p> : null}
    </section>
  );
}

function TournamentFields({ id, onSaved }: { id: string; onSaved: () => void }) {
  const base = tournaments.find((item) => item.id === id);
  const [form, setForm] = useState<TournamentPatch>({});

  useEffect(() => {
    if (!base) return;
    const current = applyTournamentOverrides([base], loadSiteSettings())[0];
    setForm({
      title: current.title,
      formatLabel: current.formatLabel,
      status: current.status,
      dateLabel: current.dateLabel,
      place: current.place,
      fee: current.fee,
      capacity: current.capacity,
      summary: current.summary,
    });
  }, [base]);

  if (!base) return null;

  function save() {
    const settings = loadSiteSettings();
    saveSiteSettings({ ...settings, tournaments: { ...settings.tournaments, [id]: form } });
    onSaved();
  }

  function reset() {
    const settings = loadSiteSettings();
    const tournamentsPatch = { ...settings.tournaments };
    delete tournamentsPatch[id];
    saveSiteSettings({ ...settings, tournaments: tournamentsPatch });
    onSaved();
  }

  return (
    <div className="mt-4 space-y-3">
      <TextField label="제목" value={form.title ?? ""} onChange={(title) => setForm({ ...form, title })} />
      <TextField
        label="형식"
        value={form.formatLabel ?? ""}
        onChange={(formatLabel) => setForm({ ...form, formatLabel })}
      />
      <label className="block text-sm font-semibold">
        상태
        <select
          value={form.status ?? "모집중"}
          onChange={(event) =>
            setForm({ ...form, status: event.target.value as TournamentStatus })
          }
          className={inputClass}
        >
          <option value="예정">예정</option>
          <option value="모집중">모집중</option>
          <option value="마감임박">마감임박</option>
          <option value="마감">마감</option>
          <option value="종료">종료</option>
        </select>
      </label>
      <TextField
        label="일정"
        value={form.dateLabel ?? ""}
        onChange={(dateLabel) => setForm({ ...form, dateLabel })}
      />
      <TextField label="장소" value={form.place ?? ""} onChange={(place) => setForm({ ...form, place })} />
      <TextField label="참가비" value={form.fee ?? ""} onChange={(fee) => setForm({ ...form, fee })} />
      <TextField
        label="정원"
        value={form.capacity ?? ""}
        onChange={(capacity) => setForm({ ...form, capacity })}
      />
      <TextArea
        label="요약"
        value={form.summary ?? ""}
        onChange={(summary) => setForm({ ...form, summary })}
      />
      <Actions onSave={save} onReset={reset} />
    </div>
  );
}

function VenueFields({ id, onSaved }: { id: string; onSaved: () => void }) {
  const base = venues.find((item) => item.id === id);
  const [form, setForm] = useState<VenuePatch>({});

  useEffect(() => {
    if (!base) return;
    const current = applyVenueOverrides([base], loadSiteSettings())[0];
    setForm({
      name: current.name,
      region: current.region,
      address: current.address,
      machineCount: current.machineCount,
      guide: current.guide,
    });
  }, [base]);

  if (!base) return null;

  function save() {
    const settings = loadSiteSettings();
    saveSiteSettings({ ...settings, venues: { ...settings.venues, [id]: form } });
    onSaved();
  }

  function reset() {
    const settings = loadSiteSettings();
    const venuesPatch = { ...settings.venues };
    delete venuesPatch[id];
    saveSiteSettings({ ...settings, venues: venuesPatch });
    onSaved();
  }

  return (
    <div className="mt-4 space-y-3">
      <TextField label="매장명" value={form.name ?? ""} onChange={(name) => setForm({ ...form, name })} />
      <TextField
        label="지역"
        value={form.region ?? ""}
        onChange={(region) => setForm({ ...form, region })}
      />
      <TextField
        label="주소"
        value={form.address ?? ""}
        onChange={(address) => setForm({ ...form, address })}
      />
      <label className="block text-sm font-semibold">
        다트라이브 대수
        <input
          type="number"
          min={1}
          value={form.machineCount ?? 1}
          onChange={(event) =>
            setForm({ ...form, machineCount: Number(event.target.value) || 1 })
          }
          className={inputClass}
        />
      </label>
      <TextArea label="위치 안내" value={form.guide ?? ""} onChange={(guide) => setForm({ ...form, guide })} />
      <Actions onSave={save} onReset={reset} />
    </div>
  );
}

function NewsFields({ id, onSaved }: { id: string; onSaved: () => void }) {
  const base = newsPosts.find((item) => item.id === id);
  const [form, setForm] = useState<NewsPatch>({});
  const [bodyText, setBodyText] = useState("");

  useEffect(() => {
    if (!base) return;
    const current = applyNewsOverrides([base], loadSiteSettings())[0];
    setForm({ title: current.title, summary: current.summary, category: current.category });
    setBodyText(current.body.join("\n"));
  }, [base]);

  if (!base) return null;

  function save() {
    const body = bodyText
      .split(/\n+/)
      .map((line) => line.trim())
      .filter(Boolean);
    const settings = loadSiteSettings();
    saveSiteSettings({
      ...settings,
      news: { ...settings.news, [id]: { ...settings.news[id], ...form, body } },
    });
    onSaved();
  }

  function reset() {
    const settings = loadSiteSettings();
    const newsPatch = { ...settings.news };
    delete newsPatch[id];
    saveSiteSettings({ ...settings, news: newsPatch });
    onSaved();
  }

  return (
    <div className="mt-4 space-y-3">
      <label className="block text-sm font-semibold">
        구분
        <select
          value={form.category ?? "소식"}
          onChange={(event) =>
            setForm({ ...form, category: event.target.value as NewsCategory })
          }
          className={inputClass}
        >
          <option value="공지">공지</option>
          <option value="소식">소식</option>
        </select>
      </label>
      <TextField label="제목" value={form.title ?? ""} onChange={(title) => setForm({ ...form, title })} />
      <TextField
        label="요약"
        value={form.summary ?? ""}
        onChange={(summary) => setForm({ ...form, summary })}
      />
      <TextArea label="본문" value={bodyText} onChange={setBodyText} />
      <Actions onSave={save} onReset={reset} />
    </div>
  );
}

function TextField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <label className="block text-sm font-semibold">
      {label}
      <input value={value} onChange={(event) => onChange(event.target.value)} className={inputClass} />
    </label>
  );
}

function TextArea({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <label className="block text-sm font-semibold">
      {label}
      <textarea
        value={value}
        rows={4}
        onChange={(event) => onChange(event.target.value)}
        className={inputClass}
      />
    </label>
  );
}

function Actions({ onSave, onReset }: { onSave: () => void; onReset: () => void }) {
  return (
    <div className="flex flex-wrap gap-2 pt-1">
      <button type="button" className={primaryButtonClass} onClick={onSave}>
        내용 저장
      </button>
      <button type="button" className={ghostButtonClass} onClick={onReset}>
        원문으로
      </button>
    </div>
  );
}
