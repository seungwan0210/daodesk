"use client";

import { useEffect, useRef, useState } from "react";
import { EntryDesk } from "@/components/admin/EntryDesk";
import { RosterDesk } from "@/components/admin/RosterDesk";
import { PodiumEditor } from "@/components/admin/PodiumEditor";
import { SketchEditor } from "@/components/admin/SketchEditor";
import { ImageField } from "@/components/ImageField";
import { ghostButtonClass, inputClass, primaryButtonClass } from "@/components/formStyles";
import { useEntries } from "@/components/useEntries";
import { useNow } from "@/components/useNow";
import { useSiteSettings } from "@/components/useSiteSettings";
import { divisionCapacityLine, divisionPaidCount, registrationStatus } from "@/lib/capacity";
import { catalogTournaments } from "@/lib/catalog";
import { createId } from "@/lib/runtime";
import { removeEntriesForTournament, sheetResultText } from "@/lib/entryService";
import { ENTRIES_EVENT, loadEntries } from "@/lib/entries";
import { readImageFile } from "@/lib/image-data";
import { deleteAsset, forgetAssets, putAsset } from "@/lib/media-store";
import { deletePodiumForTournament, loadPodium } from "@/lib/podium";
import { SKETCH_EVENT, deleteSketchesForTournament, loadSketches } from "@/lib/sketches";
import { emptyPayment } from "@/lib/payment";
import { deadlineFromInput, deadlineInputValue, formatDeadline } from "@/lib/tournament-status";
import { localizeTournament } from "@/lib/localize";
import { saveNotice } from "@/lib/notices";
import { deleteRoster } from "@/lib/rosters";
import { loadSiteSettings, saveSiteSettings } from "@/lib/site-settings";
import type { ContentLocale, Entry, ExtraField, FeeDivision, Tournament, TournamentPayment, TournamentStatus, TournamentTranslation } from "@/types";
import { AssetView } from "@/components/AssetView";
import { PlaceBadge, TournamentPreview, viewsFor, type PreviewDevice, type PreviewView } from "@/components/admin/TournamentPreview";

const statuses: TournamentStatus[] = ["예정", "모집중", "마감임박", "마감", "종료"];
const formParts = [
  ["basic", "기본정보"],
  ["schedule", "일정"],
  ["divisions", "참가부문"],
  ["pay", "결제안내"],
  ["sheet", "시트연동"],
] as const;
type FormPart = (typeof formParts)[number][0];
type ContentLang = "ko" | ContentLocale;

const contentLanguages: { id: ContentLang; label: string }[] = [
  { id: "ko", label: "한국어(기본)" },
  { id: "en", label: "English" },
  { id: "ja", label: "日本語" },
];

export type AdminPanel = null | { kind: "edit" | "entries" | "roster" | "photos"; id: string };

const quietButton = ghostButtonClass;
const rowAction =
  "border border-[#111111] px-2.5 py-1.5 text-[11px] tracking-[0.08em] transition hover:bg-[#f7f7f7]";

export function TournamentStudio({
  mode,
  panel,
  onPanel,
}: {
  mode: "manage" | "sketches";
  panel: AdminPanel;
  onPanel: (panel: AdminPanel) => void;
}) {
  const { settings, ready } = useSiteSettings();
  const now = useNow();
  const list = catalogTournaments(settings, "ko", now);
  const [draft, setDraft] = useState<Tournament | null>(null);
  const [message, setMessage] = useState("");
  const [pendingDelete, setPendingDelete] = useState<string | null>(null);
  const [storedEntries, setStoredEntries] = useState<Entry[] | null>(null);
  const [photoCounts, setPhotoCounts] = useState<Record<string, number>>({});
  const panelKey = panel ? `${panel.kind}:${panel.id}` : "";
  const previousPanel = useRef<string | null>(null);
  const skipScroll = useRef(true);
  const listRef = useRef(list);
  listRef.current = list;

  useEffect(() => {
    const sync = () => {
      setStoredEntries(loadEntries());
      const photos: Record<string, number> = {};
      for (const photo of loadSketches()) {
        photos[photo.tournamentId] = (photos[photo.tournamentId] ?? 0) + 1;
      }
      setPhotoCounts(photos);
    };
    sync();
    window.addEventListener(ENTRIES_EVENT, sync);
    window.addEventListener(SKETCH_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(ENTRIES_EVENT, sync);
      window.removeEventListener(SKETCH_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  useEffect(() => {
    if (skipScroll.current) {
      skipScroll.current = false;
      previousPanel.current = panelKey;
      return;
    }
    const promoted =
      previousPanel.current === "edit:new" && panelKey.startsWith("edit:") && panelKey !== "edit:new";
    previousPanel.current = panelKey;
    if (promoted) return;
    window.scrollTo({ top: 0 });
  }, [panelKey]);

  useEffect(() => {
    if (!ready || !panel || panel.kind !== "edit") return;
    const items = listRef.current;
    setDraft((current) => {
      if (panel.id === "new") {
        if (current && !items.some((item) => item.id === current.id)) return current;
        return blankTournament();
      }
      if (current?.id === panel.id) return current;
      return items.find((item) => item.id === panel.id) ?? null;
    });
  }, [panel, ready]);

  function save(tournament: Tournament) {
    const current = loadSiteSettings();
    const created = current.createdTournaments.some((item) => item.id === tournament.id);
    if (created || !list.some((item) => item.id === tournament.id && !current.createdTournaments.some((row) => row.id === item.id))) {
      const exists = current.createdTournaments.some((item) => item.id === tournament.id);
      saveSiteSettings({
        createdTournaments: exists
          ? current.createdTournaments.map((item) => (item.id === tournament.id ? tournament : item))
          : [tournament, ...current.createdTournaments],
      });
    } else {
      saveSiteSettings({
        tournaments: {
          ...current.tournaments,
          [tournament.id]: {
            title: tournament.title,
            summary: tournament.summary,
            dateLabel: tournament.dateLabel,
            place: tournament.place,
            fee: tournament.fee,
            capacity: tournament.capacity,
            closedEarly: tournament.closedEarly === true,
            status: tournament.status,
            entryOpensAt: tournament.entryOpensAt ?? "",
            deadlineAt: tournament.deadlineAt ?? "",
            eventAt: tournament.eventAt ?? "",
            formatLabel: tournament.formatLabel,
            tag: tournament.tag,
            notice: tournament.notice,
            coverImage: tournament.coverImage ?? "",
            backgroundImage: tournament.backgroundImage ?? "",
            detailImage: tournament.detailImage ?? "",
            gallery: tournament.gallery ?? [],
            publicFields: tournament.publicFields ?? ["divisions", "name", "paid"],
            extraFields: tournament.extraFields,
            divisions: tournament.divisions ?? [],
            payment: tournament.payment ?? emptyPayment(),
            ...(tournament.i18n ? { i18n: tournament.i18n } : {}),
          },
        },
      });
    }
    saveNotice(tournament.id, tournament.notice);
    setMessage("저장했습니다.");
  }

  function setEarly(id: string, closedEarly: boolean) {
    const current = loadSiteSettings();
    const created = current.createdTournaments.some((item) => item.id === id);
    if (created) {
      saveSiteSettings({
        createdTournaments: current.createdTournaments.map((item) => (item.id === id ? { ...item, closedEarly } : item)),
      });
    } else {
      saveSiteSettings({
        tournaments: {
          ...current.tournaments,
          [id]: { ...current.tournaments[id], closedEarly },
        },
      });
    }
    setMessage(closedEarly ? "접수를 조기 마감했습니다." : "조기 마감을 해제했습니다.");
  }

  function finish(close: boolean) {
    if (!draft) return;
    save(draft);
    if (!close && panel?.kind === "edit" && panel.id === "new") {
      onPanel({ kind: "edit", id: draft.id });
    }
    if (close) onPanel(null);
  }

  async function remove(id: string) {
    const current = loadSiteSettings();
    const target =
      current.createdTournaments.find((item) => item.id === id) ?? list.find((item) => item.id === id);
    if (target) {
      try {
        await forgetAssets([
          target.coverImage,
          target.backgroundImage,
          target.detailImage,
          ...(target.gallery ?? []),
          ...loadSketches(id).map((photo) => photo.storageKey),
          ...loadPodium(id).map((slot) => slot.storageKey),
        ]);
      } catch {
        setMessage("사진 파일을 지우지 못했습니다. 대회는 그대로 두었습니다.");
        return;
      }
      deleteSketchesForTournament(id);
      deletePodiumForTournament(id);
    }
    const removed = await removeEntriesForTournament(id);
    deleteRoster(id);
    if (current.createdTournaments.some((item) => item.id === id)) {
      saveSiteSettings({
        createdTournaments: current.createdTournaments.filter((item) => item.id !== id),
      });
    } else {
      saveSiteSettings({ hiddenTournamentIds: [...current.hiddenTournamentIds, id] });
    }
    setDraft(null);
    setPendingDelete(null);
    setMessage(`대회를 삭제했습니다. ${sheetResultText(removed.sheet)}`);
    onPanel(null);
  }

  function open(next: AdminPanel) {
    setMessage("");
    setPendingDelete(null);
    onPanel(next);
  }

  function titleOf(id: string) {
    return list.find((item) => item.id === id)?.title || "대회";
  }

  if (panel?.kind === "edit") {
    if (!draft) return null;
    return (
      <TournamentForm
        key={draft.id}
        tournament={draft}
        message={message}
        onChange={setDraft}
        onSave={() => finish(false)}
        onSaveAndClose={() => finish(true)}
        onClose={() => onPanel(null)}
        onDelete={() => remove(draft.id)}
      />
    );
  }

  if (panel?.kind === "entries") {
    return (
      <div>
        <FocusNav onBack={() => onPanel(null)} />
        <p className="mt-4 text-xs leading-5 text-[#8a8a8a]">수정과 입금 확인은 바로 저장됩니다. 다른 대회 명단은 열지 않습니다.</p>
        <div className="mt-6">
          <EntryDesk lockedTournamentId={panel.id} />
        </div>
        <div className="mt-10">
          <FocusNav onBack={() => onPanel(null)} />
        </div>
      </div>
    );
  }

  if (panel?.kind === "roster") {
    return (
      <div>
        <FocusNav onBack={() => onPanel(null)} />
        <h2 className="mt-6 text-lg font-medium">{titleOf(panel.id)} 전체 확정 명단</h2>
        <p className="mt-2 text-xs leading-5 text-[#8a8a8a]">입금 완료자를 불러오거나, 시트에서 붙여 넣어 공개 명단을 만듭니다. 바꾸면 바로 저장됩니다.</p>
        <RosterDesk tournamentId={panel.id} />
        <div className="mt-10">
          <FocusNav onBack={() => onPanel(null)} />
        </div>
      </div>
    );
  }

  if (panel?.kind === "photos") {
    return (
      <div className="max-w-3xl">
        <FocusNav onBack={() => onPanel(null)} />
        <h2 className="mt-6 text-lg font-medium">{titleOf(panel.id)} 현장 스케치</h2>
        <p className="mt-2 text-xs leading-5 text-[#8a8a8a]">이 대회의 사진과 대회 결과만 올립니다. 올리거나 지우면 바로 저장됩니다.</p>
        <SketchEditor tournamentId={panel.id} />
        <PodiumEditor tournamentId={panel.id} divisions={(list.find((item) => item.id === panel.id)?.divisions ?? []).filter((item) => item.label.trim())} />
        <div className="mt-10">
          <FocusNav onBack={() => onPanel(null)} />
        </div>
      </div>
    );
  }

  if (mode === "sketches") {
    return (
      <section>
        <h2 className="text-lg font-medium">스케치 사진</h2>
        <p className="mt-2 text-sm leading-6 text-[#8a8a8a]">대회를 고르면 그 대회의 현장 사진만 엽니다.</p>
        {message ? <p className="mt-4 text-sm">{message}</p> : null}
        <ul className="mt-6 border-t border-[#eaeaea]">
          {list.map((item, index) => (
            <li key={item.id} className="flex flex-wrap items-center gap-3 border-b border-[#eaeaea] py-4">
              <span className="w-8 text-sm tabular-nums text-[#8a8a8a]">{orderNo(index, list.length)}</span>
              <span className="border border-[#111111] px-1.5 py-0.5 text-[11px] tracking-[0.08em]">{item.status}</span>
              <p className="min-w-0 flex-1 font-medium">{item.title}</p>
              <p className="text-xs text-[#8a8a8a]">사진 {photoCounts[item.id] ?? 0}장</p>
              <button type="button" className={rowAction} onClick={() => open({ kind: "photos", id: item.id })}>
                사진
              </button>
            </li>
          ))}
        </ul>
      </section>
    );
  }

  return (
    <section>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-lg font-medium">대회 목록</h2>
          <p className="mt-2 text-sm leading-6 text-[#8a8a8a]">
            번호로 대회를 찾고, 수정 · 엔트리 · 사진 중 필요한 화면만 엽니다. 참가 부문 정원은 입금 완료 인원만 셉니다.
          </p>
        </div>
        <button type="button" className={primaryButtonClass} onClick={() => open({ kind: "edit", id: "new" })}>
          새 대회
        </button>
      </div>
      {message ? <p className="mt-4 text-sm">{message}</p> : null}
      <ul className="mt-6 border-t border-[#eaeaea]">
        {list.map((item, index) => {
          const applicants = storedEntries?.filter((entry) => entry.tournamentId === item.id).length ?? 0;
          const shown = registrationStatus(item, storedEntries ?? [], now, storedEntries != null);
          return (
          <li key={item.id} className="flex flex-wrap items-center gap-x-4 gap-y-3 border-b border-[#eaeaea] py-4">
            <span className="w-8 text-sm tabular-nums text-[#8a8a8a]">{orderNo(index, list.length)}</span>
            <div className="min-w-[12rem] flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="border border-[#111111] px-1.5 py-0.5 text-[11px] tracking-[0.08em]">{shown}</span>
                {item.closedEarly ? <span className="bg-[#111111] px-1.5 py-0.5 text-[11px] tracking-[0.08em] text-white">조기 마감</span> : null}
                <p className="font-medium">{item.title}</p>
              </div>
              <p className="mt-1 text-xs text-[#8a8a8a]">
                마감 {formatDeadline(item.deadlineAt) || "미정"} · 접수 {applicants}명 · {divisionCapacityLine(item, storedEntries)}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button type="button" className={rowAction} onClick={() => setEarly(item.id, !item.closedEarly)}>
                {item.closedEarly ? "마감 해제" : "조기 마감"}
              </button>
              <button type="button" className={rowAction} onClick={() => open({ kind: "edit", id: item.id })}>
                수정
              </button>
              <button type="button" className={rowAction} onClick={() => open({ kind: "entries", id: item.id })}>
                엔트리
              </button>
              <button type="button" className={rowAction} onClick={() => open({ kind: "roster", id: item.id })}>
                명단
              </button>
              <button type="button" className={rowAction} onClick={() => open({ kind: "photos", id: item.id })}>
                사진
              </button>
              {pendingDelete === item.id ? (
                <button type="button" className="bg-[#111111] px-2.5 py-1.5 text-[11px] tracking-[0.08em] text-white" onClick={() => remove(item.id)}>
                  정말 삭제
                </button>
              ) : (
                <button type="button" className={rowAction} onClick={() => setPendingDelete(item.id)}>
                  삭제
                </button>
              )}
            </div>
          </li>
          );
        })}
      </ul>
    </section>
  );
}

function FocusNav({ onBack }: { onBack: () => void }) {
  return (
    <div className="flex flex-wrap gap-2">
      <button type="button" className={quietButton} onClick={onBack}>
        ← 뒤로가기
      </button>
      <button type="button" className={primaryButtonClass} onClick={onBack}>
        저장 후 돌아가기
      </button>
    </div>
  );
}

function orderNo(index: number, total: number) {
  const width = total >= 100 ? 3 : 2;
  return String(index + 1).padStart(width, "0");
}

function blankTournament(): Tournament {
  return {
    id: createId(),
    title: "",
    tag: "싱글",
    formatLabel: "",
    dateLabel: "",
    place: "",
    fee: "",
    capacity: "",
    closedEarly: false,
    status: "모집중",
    entryOpensAt: "",
    deadlineAt: "",
    eventAt: "",
    summary: "",
    notice: "",
    accent: "red",
    extraFields: [],
    divisions: [],
    payment: emptyPayment(),
    coverImage: "",
    backgroundImage: "",
    detailImage: "",
    gallery: [],
    publicFields: ["divisions", "name", "paid"],
  };
}

function TournamentForm({
  tournament,
  message,
  onChange,
  onSave,
  onSaveAndClose,
  onClose,
  onDelete,
}: {
  tournament: Tournament;
  message: string;
  onChange: (tournament: Tournament) => void;
  onSave: () => void;
  onSaveAndClose: () => void;
  onClose: () => void;
  onDelete: () => void;
}) {
  const [part, setPart] = useState<FormPart>("basic");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [contentLang, setContentLang] = useState<ContentLang>("ko");
  const [spot, setSpot] = useState<string | null>(null);
  const [previewView, setPreviewView] = useState<PreviewView>("card");
  const [device, setDevice] = useState<PreviewDevice>("pc");
  const formRef = useRef<HTMLElement>(null);

  function showSpot(next: string) {
    setSpot(next);
    setPreviewView((current) => {
      const views = viewsFor(next);
      if (views.length === 0 || views.includes(current)) return current;
      return views[0];
    });
  }

  useEffect(() => {
    const node = formRef.current;
    if (!node) return;
    const onFocusIn = (event: FocusEvent) => {
      const target = event.target;
      if (!(target instanceof HTMLElement)) return;
      const next = target.closest("[data-spot]")?.getAttribute("data-spot");
      if (next) showSpot(next);
    };
    node.addEventListener("focusin", onFocusIn);
    return () => node.removeEventListener("focusin", onFocusIn);
  });

  function pickSpot(next: string) {
    const nextPart = partFor(next);
    if (nextPart) setPart(nextPart);
    showSpot(next);
    window.setTimeout(() => {
      const node = document.getElementById(`editor-spot-${next}`);
      node?.scrollIntoView({ block: "center", behavior: "smooth" });
      const field = node?.querySelector("input, textarea, select");
      if (field instanceof HTMLElement) field.focus({ preventScroll: true });
    }, 60);
  }

  function patch(next: Partial<Tournament>) {
    onChange({ ...tournament, ...next });
  }

  function updateDivision(id: string, next: Partial<FeeDivision>) {
    patch({
      divisions: (tournament.divisions ?? []).map((item) => (item.id === id ? { ...item, ...next } : item)),
    });
  }

  function patchPayment(next: Partial<TournamentPayment>) {
    patch({ payment: { ...(tournament.payment ?? emptyPayment()), ...next } });
  }

  function updateField(id: string, next: Partial<ExtraField>) {
    patch({
      extraFields: tournament.extraFields.map((field) => (field.id === id ? { ...field, ...next } : field)),
    });
  }

  function moveField(index: number, delta: number) {
    const next = [...tournament.extraFields];
    const target = index + delta;
    if (target < 0 || target >= next.length) return;
    const [item] = next.splice(index, 1);
    next.splice(target, 0, item);
    patch({ extraFields: next });
  }

  return (
    <section ref={formRef} data-preview-link="on">
      <FormBar
        title={tournament.title}
        message={message}
        onClose={onClose}
        onSave={onSave}
        onSaveAndClose={onSaveAndClose}
      />
      <div className="mt-6 lg:grid lg:grid-cols-[minmax(0,0.92fr)_minmax(0,1.08fr)] lg:items-start lg:gap-8">
      <div className="lg:pb-[calc(100dvh-14rem)]">
      <div className="flex flex-wrap gap-2" role="tablist" aria-label="콘텐츠 언어">
        {contentLanguages.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={contentLang === item.id}
            onClick={() => setContentLang(item.id)}
            className={contentLang === item.id ? "bg-[#111111] px-3 py-2 text-sm text-white" : quietButton}
          >
            {item.label}
          </button>
        ))}
      </div>
      <p className="mt-3 text-xs leading-5 text-[#8a8a8a]">
        {contentLang === "ko"
          ? "한국어가 기본값입니다. 일정, 정원, 가격, 계좌, 사진은 이 탭에서 관리합니다."
          : "방문자에게 보여줄 문구만 넣습니다. 비워 두면 한국어가 그대로 보입니다."}
      </p>
      {contentLang === "ko" ? (
      <>
      <div className="mt-6 flex flex-wrap gap-2" role="tablist" aria-label="대회 수정">
        {formParts.map(([id, label]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={part === id}
            onClick={() => setPart(id)}
            className={part === id ? "bg-[#111111] px-3 py-2 text-sm text-white" : quietButton}
          >
            {label}
          </button>
        ))}
      </div>

      <div className={part === "basic" ? "mt-6" : "hidden"}>
        <label id="editor-spot-title" data-spot="title" className="block scroll-mt-40 text-sm">
          대회명
          <PlaceBadge spot="title" />
          <input value={tournament.title} onChange={(event) => patch({ title: event.target.value })} className={inputClass} />
        </label>
        <label id="editor-spot-status" data-spot="status" className="mt-4 block scroll-mt-40 text-sm">
          상태
          <PlaceBadge spot="status" />
          <select
            value={tournament.status}
            onChange={(event) => patch({ status: event.target.value as TournamentStatus })}
            className={inputClass}
          >
            {statuses.map((status) => (
              <option key={status}>{status}</option>
            ))}
          </select>
        </label>
        <div className="mt-4">
          <button
            type="button"
            aria-pressed={tournament.closedEarly === true}
            onClick={() => patch({ closedEarly: !tournament.closedEarly })}
            className={tournament.closedEarly ? "bg-[#111111] px-3 py-2 text-xs tracking-[0.08em] text-white" : quietButton}
          >
            {tournament.closedEarly ? "조기 마감 ON" : "조기 마감 OFF"}
          </button>
          <p className="mt-2 text-xs leading-5 text-[#8a8a8a]">켜면 정원과 관계없이 신규 신청이 닫힙니다. 저장해야 방문자 화면에 반영됩니다.</p>
        </div>
        <label id="editor-spot-place" data-spot="place" className="mt-4 block scroll-mt-40 text-sm">
          장소
          <PlaceBadge spot="place" />
          <input value={tournament.place} onChange={(event) => patch({ place: event.target.value })} className={inputClass} />
        </label>
        <p className="mt-4 text-xs leading-5 text-[#8a8a8a]">
          이름, 영문명, 연락처, 이메일, 비밀번호 4자리, 카드번호는 모든 대회 신청에 자동으로 들어갑니다. 참가 부문과 금액은 참가부문 탭에서 넣습니다.
        </p>
        <label id="editor-spot-notice" data-spot="notice" className="mt-4 block scroll-mt-40 text-sm">
          안내
          <PlaceBadge spot="notice" />
          <textarea value={tournament.notice} onChange={(event) => patch({ notice: event.target.value })} rows={3} className={inputClass} />
        </label>
        <label id="editor-spot-summary" data-spot="summary" className="mt-4 block scroll-mt-40 text-sm">
          한 줄 설명
          <PlaceBadge spot="summary" />
          <input value={tournament.summary} onChange={(event) => patch({ summary: event.target.value })} className={inputClass} />
        </label>
        <div id="editor-spot-cover" data-spot="cover" className="scroll-mt-40">
          <ImageField
            label={<>대표 사진 <PlaceBadge spot="cover" /></>}
            value={tournament.coverImage ?? ""}
            onChange={(coverImage) => patch({ coverImage })}
            hint="목록 카드용. 권장 1200×1600px, 세로 3:4. 카드에서는 상단 기준으로 잘라 고정 칸에 맞춥니다."
          />
        </div>
        <GalleryEditor images={tournament.gallery ?? []} onChange={(gallery) => patch({ gallery })} />
        <div id="editor-spot-public" data-spot="public" className="scroll-mt-40">
          <PublicFieldPicker tournament={tournament} onChange={(publicFields) => patch({ publicFields })} />
        </div>
        <div className="mt-8">
          <div className="flex items-center justify-between">
            <h3 className="text-sm">
              신청 추가 항목
              <PlaceBadge spot="extra-field" />
            </h3>
            <button
              type="button"
              className="text-xs underline"
              onClick={() =>
                patch({
                  extraFields: [...tournament.extraFields, { id: createId(), label: "", required: false }],
                })
              }
            >
              항목 추가
            </button>
          </div>
          {tournament.extraFields.map((field, index) => (
            <div key={field.id} id={`editor-spot-extra-${field.id}`} data-spot={`extra-${field.id}`} className="mt-4 scroll-mt-40 border-t border-[#eaeaea] pt-4">
              <p className="text-xs tabular-nums text-[#8a8a8a]">{orderNo(index, tournament.extraFields.length)}</p>
              <div className="mt-2 flex gap-3 text-xs">
                <button type="button" className="underline" onClick={() => moveField(index, -1)}>
                  위로
                </button>
                <button type="button" className="underline" onClick={() => moveField(index, 1)}>
                  아래로
                </button>
              </div>
              <input
                value={field.label}
                onChange={(event) => updateField(field.id, { label: event.target.value })}
                placeholder="질문"
                className={inputClass}
              />
              <select
                value={fieldKind(field)}
                onChange={(event) => updateField(field.id, kindPatch(event.target.value))}
                className={inputClass}
              >
                <option value="text">텍스트</option>
                <option value="long">긴 글</option>
                <option value="select">선택</option>
              </select>
              {field.options ? (
                <input
                  value={field.options.join(", ")}
                  onChange={(event) => {
                    const options = event.target.value
                      .split(",")
                      .map((item) => item.trim())
                      .filter(Boolean);
                    updateField(field.id, { options: options.length > 0 ? options : [""] });
                  }}
                  placeholder="선택지, 쉼표로 구분"
                  className={inputClass}
                />
              ) : null}
              <label className="mt-3 flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={Boolean(field.required)}
                  onChange={(event) => updateField(field.id, { required: event.target.checked })}
                />
                필수
              </label>
              <button
                type="button"
                className="mt-2 text-xs underline"
                onClick={() => patch({ extraFields: tournament.extraFields.filter((item) => item.id !== field.id) })}
              >
                항목 삭제
              </button>
            </div>
          ))}
        </div>
      </div>

      <div className={part === "divisions" ? "mt-6" : "hidden"}>
        <DivisionFees tournament={tournament} onPatch={patch} onUpdate={updateDivision} />
      </div>

      <div className={part === "schedule" ? "mt-6" : "hidden"}>
        <label id="editor-spot-opens" data-spot="opens" className="block scroll-mt-40 text-sm">
          엔트리 시작
          <PlaceBadge spot="opens" />
          <input
            type="datetime-local"
            value={deadlineInputValue(tournament.entryOpensAt)}
            onChange={(event) => patch({ entryOpensAt: deadlineFromInput(event.target.value) })}
            className={inputClass}
          />
        </label>
        <label id="editor-spot-deadline" data-spot="deadline" className="mt-4 block scroll-mt-40 text-sm">
          엔트리 마감
          <PlaceBadge spot="deadline" />
          <input
            type="datetime-local"
            value={deadlineInputValue(tournament.deadlineAt)}
            onChange={(event) => patch({ deadlineAt: deadlineFromInput(event.target.value) })}
            className={inputClass}
          />
        </label>
        <label id="editor-spot-event" data-spot="event" className="mt-4 block scroll-mt-40 text-sm">
          대회일
          <PlaceBadge spot="event" />
          <input
            type="date"
            value={tournament.eventAt ?? ""}
            onChange={(event) => patch({ eventAt: event.target.value })}
            className={inputClass}
          />
        </label>
        <p className="mt-2 text-xs leading-5 text-[#8a8a8a]">
          시작 전에는 예정이고 신청이 되지 않습니다. 시작 시각이 되면 모집중, 마감 시각이 되면 마감입니다. 대회일이 지나면 종료가 되어 지난대회로 이동합니다. 시간을 비우면 위에서 고른 상태를 그대로 씁니다.
        </p>
        <label id="editor-spot-date" data-spot="date" className="mt-4 block scroll-mt-40 text-sm">
          일정
          <PlaceBadge spot="date" />
          <input value={tournament.dateLabel} onChange={(event) => patch({ dateLabel: event.target.value })} className={inputClass} />
        </label>
      </div>

      <div className={part === "pay" ? "mt-6" : "hidden"}>
        <PaymentSettings payment={tournament.payment ?? emptyPayment()} onChange={patchPayment} />
      </div>

      <div className={part === "sheet" ? "mt-6" : "hidden"}>
        <SheetLink />
      </div>
      </>
      ) : (
        <TranslationFields lang={contentLang} tournament={tournament} onChange={onChange} />
      )}

      <div className="mt-10 border-t border-[#eaeaea] pt-6">
        <FormBar
          title={tournament.title}
          message={message}
          onClose={onClose}
          onSave={onSave}
          onSaveAndClose={onSaveAndClose}
        />
        <div className="mt-4">
          {confirmDelete ? (
            <button type="button" className="bg-[#111111] px-3 py-2 text-xs tracking-[0.12em] text-white" onClick={onDelete}>
              정말 삭제
            </button>
          ) : (
            <button type="button" className="text-xs underline" onClick={() => setConfirmDelete(true)}>
              이 대회 삭제
            </button>
          )}
        </div>
      </div>
      </div>
      <div className="mt-8 lg:mt-0 lg:self-stretch">
        <div className="lg:sticky lg:top-[12.25rem] lg:flex lg:max-h-[calc(100dvh-13.5rem)] lg:flex-col">
          <p className="mb-3 shrink-0 text-[11px] tracking-[0.16em] text-[#8a8a8a]">
            미리보기 · {contentLanguages.find((item) => item.id === contentLang)?.label}
            {contentLang === "ko" ? "" : " · 빈 문구는 한국어"}
          </p>
          <TournamentPreview
            tournament={contentLang === "ko" ? tournament : localizeTournament(tournament, contentLang)}
            spot={spot}
            view={previewView}
            device={device}
            onPick={pickSpot}
            onView={setPreviewView}
            onDevice={setDevice}
          />
        </div>
      </div>
      </div>
    </section>
  );
}

function TranslationFields({
  lang,
  tournament,
  onChange,
}: {
  lang: ContentLocale;
  tournament: Tournament;
  onChange: (next: Tournament) => void;
}) {
  const copy = tournament.i18n?.[lang] ?? {};
  const divisions = tournament.divisions ?? [];

  function write(next: TournamentTranslation) {
    onChange({ ...tournament, i18n: { ...tournament.i18n, [lang]: next } });
  }

  function setText(key: "title" | "summary" | "notice" | "place" | "dateLabel" | "bankNote" | "paypalNote", value: string) {
    write({ ...copy, [key]: value });
  }

  function setDivision(id: string, value: string) {
    write({ ...copy, divisions: { ...copy.divisions, [id]: value } });
  }

  function setField(id: string, next: { label?: string; placeholder?: string; options?: string[] }) {
    write({ ...copy, fields: { ...copy.fields, [id]: { ...copy.fields?.[id], ...next } } });
  }

  return (
    <div className="mt-6">
      <p className="text-xs leading-5 text-[#8a8a8a]">
        이름, 영문명, 연락처, 이메일, 비밀번호 4자리, 카드번호는 대회마다 번역하지 않습니다. 방문자가 고른 화면 언어에 맞춰 자동으로 바뀝니다. 여기서는 대회 문구와 참가 부문명만 넣습니다.
      </p>
      <TextField id="title" label="대회명" value={copy.title ?? ""} fallback={tournament.title} onChange={(value) => setText("title", value)} />
      <TextField id="summary" label="한 줄 설명" value={copy.summary ?? ""} fallback={tournament.summary} onChange={(value) => setText("summary", value)} />
      <TextField id="notice" label="안내" value={copy.notice ?? ""} fallback={tournament.notice} rows={3} onChange={(value) => setText("notice", value)} />
      <TextField id="place" label="장소" value={copy.place ?? ""} fallback={tournament.place} onChange={(value) => setText("place", value)} />
      <TextField id="date" label="일정 문구" value={copy.dateLabel ?? ""} fallback={tournament.dateLabel} onChange={(value) => setText("dateLabel", value)} />
      <div className="mt-8 border-t border-[#eaeaea] pt-6">
        <h3 className="text-sm">참가 부문명</h3>
        {divisions.length === 0 ? (
          <p className="mt-2 text-xs leading-5 text-[#8a8a8a]">한국어 탭의 참가부문에서 부문을 만든 뒤, 여기서 이름만 번역합니다.</p>
        ) : (
          divisions.map((division, index) => (
            <label key={division.id} id={`editor-spot-division-${division.id}`} data-spot={`division-${division.id}`} className="mt-4 block scroll-mt-40 text-sm">
              <span className="text-xs tabular-nums text-[#8a8a8a]">{orderNo(index, divisions.length)}</span>
              <span className="mt-1 block">부문명</span>
              <input
                value={copy.divisions?.[division.id] ?? ""}
                onChange={(event) => setDivision(division.id, event.target.value)}
                placeholder={division.label || "한국어 부문명"}
                className={inputClass}
              />
            </label>
          ))
        )}
      </div>
      <div className="mt-8 border-t border-[#eaeaea] pt-6">
        <h3 className="text-sm">결제 안내 문구</h3>
        <TextField id="bankNote" label="계좌 안내" value={copy.bankNote ?? ""} fallback={tournament.payment?.bankNote ?? ""} rows={2} onChange={(value) => setText("bankNote", value)} />
        <TextField id="paypalNote" label="PayPal 안내" value={copy.paypalNote ?? ""} fallback={tournament.payment?.paypalNote ?? ""} rows={2} onChange={(value) => setText("paypalNote", value)} />
      </div>
      <div className="mt-8 border-t border-[#eaeaea] pt-6">
        <h3 className="text-sm">신청 추가 항목</h3>
        {tournament.extraFields.length === 0 ? (
          <p className="mt-2 text-xs leading-5 text-[#8a8a8a]">한국어 탭에서 질문을 만든 뒤, 여기서 질문과 선택지를 번역합니다.</p>
        ) : (
          tournament.extraFields.map((field, index) => (
            <div key={field.id} id={`editor-spot-extra-${field.id}`} data-spot={`extra-${field.id}`} className="mt-4 scroll-mt-40 border-t border-[#eaeaea] pt-4">
              <p className="text-xs tabular-nums text-[#8a8a8a]">{orderNo(index, tournament.extraFields.length)}</p>
              <label className="mt-2 block text-sm">
                질문
                <input
                  value={copy.fields?.[field.id]?.label ?? ""}
                  onChange={(event) => setField(field.id, { label: event.target.value })}
                  placeholder={field.label || "한국어 질문"}
                  className={inputClass}
                />
              </label>
              {field.options ? (
                <label className="mt-3 block text-sm">
                  선택지
                  <input
                    value={(copy.fields?.[field.id]?.options ?? []).join(", ")}
                    onChange={(event) =>
                      setField(field.id, {
                        options: event.target.value.split(",").map((item) => item.trim()),
                      })
                    }
                    placeholder={field.options.join(", ")}
                    className={inputClass}
                  />
                </label>
              ) : (
                <label className="mt-3 block text-sm">
                  안내 문구
                  <input
                    value={copy.fields?.[field.id]?.placeholder ?? ""}
                    onChange={(event) => setField(field.id, { placeholder: event.target.value })}
                    placeholder={field.placeholder || "한국어 안내"}
                    className={inputClass}
                  />
                </label>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}

function TextField({
  id,
  label,
  value,
  fallback,
  rows,
  onChange,
}: {
  id: string;
  label: string;
  value: string;
  fallback: string;
  rows?: number;
  onChange: (value: string) => void;
}) {
  const className = "mt-4 block scroll-mt-40 text-sm";
  const field = rows ? (
    <textarea value={value} rows={rows} onChange={(event) => onChange(event.target.value)} placeholder={fallback || "한국어 문구"} className={inputClass} />
  ) : (
    <input value={value} onChange={(event) => onChange(event.target.value)} placeholder={fallback || "한국어 문구"} className={inputClass} />
  );
  return (
    <label id={`editor-spot-${id}`} data-spot={id} className={className}>
      {label}
      <PlaceBadge spot={id} />
      {field}
    </label>
  );
}

function partFor(spot: string): FormPart | null {
  if (spot.startsWith("division-")) return "divisions";
  if (spot === "opens" || spot === "deadline" || spot === "event" || spot === "date") return "schedule";
  if (spot.startsWith("bank") || spot.startsWith("paypal") || spot === "accountNumber" || spot === "accountHolder") return "pay";
  if (spot === "sheet") return "sheet";
  return "basic";
}

function FormBar({
  title,
  message,
  onClose,
  onSave,
  onSaveAndClose,
}: {
  title: string;
  message: string;
  onClose: () => void;
  onSave: () => void;
  onSaveAndClose: () => void;
}) {
  const ready = Boolean(title.trim());
  return (
    <div className="relative z-20 flex flex-wrap items-center gap-2">
      <button type="button" className={quietButton} onClick={onClose}>
        ← 뒤로가기
      </button>
      <button type="button" className={primaryButtonClass} onClick={onSave} disabled={!ready}>
        저장
      </button>
      <button type="button" className={quietButton} onClick={onSaveAndClose} disabled={!ready}>
        저장 후 돌아가기
      </button>
      {message ? <p className="text-sm">{message}</p> : null}
    </div>
  );
}

function DivisionFees({
  tournament,
  onPatch,
  onUpdate,
}: {
  tournament: Tournament;
  onPatch: (next: Partial<Tournament>) => void;
  onUpdate: (id: string, next: Partial<FeeDivision>) => void;
}) {
  const divisions = tournament.divisions ?? [];
  const storedEntries = useEntries();
  const [usdText, setUsdText] = useState<Record<string, string>>({});

  function changeUsd(id: string, raw: string) {
    const cleaned = raw.replace(/[^\d.]/g, "").replace(/(\..*)\./g, "$1");
    setUsdText((current) => ({ ...current, [id]: cleaned }));
    if (!cleaned || cleaned === ".") {
      onUpdate(id, { usd: undefined });
      return;
    }
    const value = Number(cleaned);
    onUpdate(id, { usd: Number.isFinite(value) ? value : undefined });
  }

  return (
    <div className="mt-8 border-t border-[#eaeaea] pt-6">
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-sm">
          참가 부문 · 금액
          <PlaceBadge spot="division-field" />
        </h3>
        <button
          type="button"
          className="text-xs underline"
          onClick={() =>
            onPatch({
              divisions: [...divisions, { id: createId(), label: "", krw: 0 }],
            })
          }
        >
          부문 추가
        </button>
      </div>
      <p className="mt-2 text-xs leading-5 text-[#8a8a8a]">
        부문 이름과 금액을 넣을 때 인원도 함께 넣습니다. 그 부문을 고르고 입금이 끝난 사람이 인원에 닿으면 그 부문은 더 고를 수 없습니다. 인원을 비우면 그 부문은 제한이 없습니다.
      </p>
      {divisions.map((division, index) => (
        <div key={division.id} id={`editor-spot-division-${division.id}`} data-spot={`division-${division.id}`} className="mt-4 scroll-mt-40 border-t border-[#eaeaea] pt-4">
          <p className="text-xs tabular-nums text-[#8a8a8a]">{orderNo(index, divisions.length)}</p>
          <label className="mt-2 block text-sm">
            부문명
            <input
              value={division.label}
              onChange={(event) => onUpdate(division.id, { label: event.target.value })}
              placeholder="예: Day 1, 상급"
              className={inputClass}
            />
          </label>
          <div className="mt-3 grid gap-3 sm:grid-cols-3">
            <label className="block text-sm">
              국내 참가비 (KRW)
              <input
                value={String(division.krw)}
                inputMode="numeric"
                onChange={(event) => onUpdate(division.id, { krw: Number(event.target.value.replace(/\D/g, "") || 0) })}
                className={inputClass}
              />
            </label>
            <label className="block text-sm">
              해외 참가비 (USD)
              <input
                value={usdText[division.id] ?? (division.usd == null ? "" : String(division.usd))}
                inputMode="decimal"
                placeholder="선택"
                onChange={(event) => changeUsd(division.id, event.target.value)}
                className={inputClass}
              />
            </label>
            <label className="block text-sm">
              인원
              <input
                value={division.capacityLimit == null ? "" : String(division.capacityLimit)}
                inputMode="numeric"
                placeholder="제한 없음"
                onChange={(event) => {
                  const raw = event.target.value.replace(/\D/g, "");
                  onUpdate(division.id, { capacityLimit: raw && Number(raw) > 0 ? Number(raw) : null });
                }}
                className={inputClass}
              />
            </label>
          </div>
          {division.capacityLimit != null ? (
            <p className="mt-2 text-xs text-[#8a8a8a]">
              입금 {storedEntries ? divisionPaidCount(storedEntries, tournament.id, division.id) : "…"}/{division.capacityLimit}명
            </p>
          ) : null}
          <button
            type="button"
            className="mt-3 text-xs underline"
            onClick={() => onPatch({ divisions: divisions.filter((item) => item.id !== division.id) })}
          >
            부문 삭제
          </button>
        </div>
      ))}
    </div>
  );
}

function PaymentSettings({ payment, onChange }: { payment: TournamentPayment; onChange: (next: Partial<TournamentPayment>) => void }) {
  return (
    <div>
      <h3 className="text-sm">
        결제 안내
        <PlaceBadge spot="bankName" />
      </h3>
      <div className="mt-4 border border-[#eaeaea] p-4">
        <p className="text-sm">국내 계좌이체</p>
        <label id="editor-spot-bankName" data-spot="bankName" className="mt-3 block scroll-mt-40 text-sm">
          은행명
          <PlaceBadge spot="bankName" />
          <input value={payment.bankName} onChange={(event) => onChange({ bankName: event.target.value })} className={inputClass} />
        </label>
        <label id="editor-spot-accountNumber" data-spot="accountNumber" className="mt-3 block scroll-mt-40 text-sm">
          계좌번호
          <PlaceBadge spot="accountNumber" />
          <input value={payment.accountNumber} onChange={(event) => onChange({ accountNumber: event.target.value })} className={inputClass} />
        </label>
        <label id="editor-spot-accountHolder" data-spot="accountHolder" className="mt-3 block scroll-mt-40 text-sm">
          예금주
          <PlaceBadge spot="accountHolder" />
          <input value={payment.accountHolder} onChange={(event) => onChange({ accountHolder: event.target.value })} className={inputClass} />
        </label>
        <label id="editor-spot-bankNote" data-spot="bankNote" className="mt-3 block scroll-mt-40 text-sm">
          추가 안내
          <PlaceBadge spot="bankNote" />
          <textarea value={payment.bankNote} onChange={(event) => onChange({ bankNote: event.target.value })} rows={2} className={inputClass} />
        </label>
      </div>
      <div className="mt-4 border border-[#eaeaea] p-4">
        <p className="text-sm">해외 PayPal</p>
        <label id="editor-spot-paypalUrl" data-spot="paypalUrl" className="mt-3 block scroll-mt-40 text-sm">
          PayPal.Me 링크 또는 결제 URL
          <PlaceBadge spot="paypalUrl" />
          <input
            value={payment.paypalUrl}
            onChange={(event) => onChange({ paypalUrl: event.target.value })}
            placeholder="https://paypal.me/이름"
            className={inputClass}
          />
        </label>
        <p className="mt-2 text-xs leading-5 text-[#8a8a8a]">PayPal.Me 링크면 신청자가 고른 USD 합계가 주소 뒤에 붙어 결제 화면으로 넘어갑니다.</p>
        <label id="editor-spot-paypalEmail" data-spot="paypalEmail" className="mt-3 block scroll-mt-40 text-sm">
          PayPal 수취 이메일
          <PlaceBadge spot="paypalEmail" />
          <input value={payment.paypalEmail} onChange={(event) => onChange({ paypalEmail: event.target.value })} className={inputClass} />
        </label>
        <label id="editor-spot-paypalNote" data-spot="paypalNote" className="mt-3 block scroll-mt-40 text-sm">
          추가 안내
          <PlaceBadge spot="paypalNote" />
          <textarea value={payment.paypalNote} onChange={(event) => onChange({ paypalNote: event.target.value })} rows={2} className={inputClass} />
        </label>
      </div>
    </div>
  );
}

function SheetLink() {
  const [url, setUrl] = useState("");
  const [note, setNote] = useState("");

  useEffect(() => {
    setUrl(loadSiteSettings().sheetWebhookUrl ?? "");
  }, []);

  function saveUrl() {
    const next = url.trim();
    if (next && !/^https:\/\//i.test(next)) {
      setNote("시트 주소는 https로 시작해야 합니다.");
      return;
    }
    saveSiteSettings({ sheetWebhookUrl: next });
    setNote(next ? "시트 주소를 저장했습니다. 대회 입력 내용은 그대로입니다." : "시트 주소를 지웠습니다. 접수는 이 브라우저에만 남습니다.");
  }

  return (
    <div id="editor-spot-sheet" data-spot="sheet" className="scroll-mt-40">
      <h3 className="text-sm">
        구글 시트 연동
        <PlaceBadge spot="sheet" />
      </h3>
      <p className="mt-2 text-xs leading-5 text-[#8a8a8a]">
        주소는 사이트 전체에서 하나입니다. 여기서 저장하면 엔트리 정산의 주소와 같아집니다. 4자리 비밀번호는 시트로 보내지 않습니다. 접수는 이 브라우저에 먼저 저장되고, 주소가 있으면 보내기를 시도합니다. 시트 응답은 확인할 수 없습니다. 비워 두면 이 브라우저에만 저장됩니다.
      </p>
      <label className="mt-4 block text-sm">
        웹 앱 주소
        <input
          value={url}
          onChange={(event) => setUrl(event.target.value)}
          placeholder="https://"
          className={inputClass}
        />
      </label>
      <button type="button" className={`${quietButton} mt-4`} onClick={saveUrl}>
        시트 주소 저장
      </button>
      {note ? <p className="mt-3 text-sm">{note}</p> : null}
    </div>
  );
}

function fieldKind(field: ExtraField) {
  if (field.options) return "select";
  if (field.multiline) return "long";
  return "text";
}

function kindPatch(kind: string): Partial<ExtraField> {
  if (kind === "long") return { multiline: true, options: undefined };
  if (kind === "select") return { multiline: false, options: [""] };
  return { multiline: false, options: undefined };
}

function GalleryEditor({ images, onChange }: { images: string[]; onChange: (images: string[]) => void }) {
  const [draft, setDraft] = useState("");
  const [progress, setProgress] = useState("");
  const [error, setError] = useState("");

  function move(index: number, delta: number) {
    const next = [...images];
    const target = index + delta;
    if (target < 0 || target >= next.length) return;
    const [item] = next.splice(index, 1);
    next.splice(target, 0, item);
    onChange(next);
  }

  function add() {
    if (!draft) return;
    onChange([...images, draft]);
    setDraft("");
  }

  async function onFiles(list: FileList | null) {
    const files = [...(list ?? [])].filter((file) => file.type.startsWith("image/"));
    if (files.length === 0) return;
    setError("");
    const next = [...images];
    for (let index = 0; index < files.length; index += 1) {
      setProgress(`${index + 1} / ${files.length} 올리는 중`);
      try {
        next.push(await putAsset(await readImageFile(files[index])));
      } catch {
        setError("일부 사진을 읽지 못했습니다.");
      }
    }
    onChange(next);
    setProgress(next.length > images.length ? `${next.length - images.length}장을 넣었습니다. 저장하면 상세 화면에 반영됩니다.` : "");
  }

  return (
    <div id="editor-spot-gallery" data-spot="gallery" className="mt-6 scroll-mt-40">
      <h3 className="text-sm">
        상세 사진
        <PlaceBadge spot="gallery" />
      </h3>
      <p className="mt-2 text-xs leading-5 text-[#8a8a8a]">본문 사진. 권장 가로 1600px, 세로는 자유. 상세 본문에서는 잘리지 않고 전체가 보입니다.</p>
      <input
        type="file"
        accept="image/*"
        multiple
        className="mt-3 block text-xs"
        onChange={(event) => {
          void onFiles(event.target.files);
          event.target.value = "";
        }}
      />
      {progress ? <p className="mt-2 text-xs">{progress}</p> : null}
      {error ? <p className="mt-2 text-xs">{error}</p> : null}
      <ul className="mt-3 space-y-4">
        {images.map((src, index) => (
          <li key={`${src}-${index}`}>
            <p className="mb-1 text-xs tabular-nums text-[#8a8a8a]">{orderNo(index, images.length)}</p>
            <AssetView src={src} alt="" className="h-40 w-full bg-[#f7f7f7] object-contain" />
            <div className="mt-2 flex gap-3 text-xs">
              <button type="button" className="underline" onClick={() => move(index, -1)}>
                위로
              </button>
              <button type="button" className="underline" onClick={() => move(index, 1)}>
                아래로
              </button>
              <button
                type="button"
                className="underline"
                onClick={() => {
                  void deleteAsset(src)
                    .then(() => onChange(images.filter((_, item) => item !== index)))
                    .catch(() => setError("사진을 지우지 못했습니다. 다시 시도해 주세요."));
                }}
              >
                삭제
              </button>
            </div>
          </li>
        ))}
      </ul>
      <ImageField
        label="사진 추가"
        value={draft}
        onChange={(value) => {
          if (value.startsWith("asset:") || value.startsWith("data:")) {
            onChange([...images, value]);
            setDraft("");
            return;
          }
          setDraft(value);
        }}
      />
      <button type="button" className="mt-3 text-xs underline" onClick={add} disabled={!draft.trim()}>
        주소로 목록에 넣기
      </button>
    </div>
  );
}

function PublicFieldPicker({
  tournament,
  onChange,
}: {
  tournament: Tournament;
  onChange: (fields: string[]) => void;
}) {
  const selected = new Set(tournament.publicFields ?? ["divisions", "name", "paid"]);
  const options = [
    ["divisions", "참가 부문"],
    ["name", "이름"],
    ["englishName", "영문명"],
    ["phone", "연락처"],
    ["email", "이메일"],
    ["card", "카드번호"],
    ["paid", "입금"],
    ...tournament.extraFields.filter((field) => field.label.trim()).map((field) => [field.id, field.label]),
  ];

  function toggle(id: string) {
    const next = new Set(selected);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    onChange([...next]);
  }

  return (
    <fieldset className="mt-8">
      <legend className="text-sm">
        참가 확인에 표시
        <PlaceBadge spot="public" />
      </legend>
      <div className="mt-3 space-y-2">
        {options.map(([id, label]) => (
          <label key={id} className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={selected.has(id)} onChange={() => toggle(id)} />
            {label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
