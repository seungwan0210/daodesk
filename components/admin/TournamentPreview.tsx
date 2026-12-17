"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { PhotoFrame } from "@/components/PhotoFrame";
import { AssetView } from "@/components/AssetView";
import { backdropImage } from "@/components/HeroBackdrop";
import { useEntries } from "@/components/useEntries";
import { useNow } from "@/components/useNow";
import { divisionIsFull, divisionPaidCount, limitOf, registrationStatus } from "@/lib/capacity";
import { emptyPayment, formatMoney, quoteTotal } from "@/lib/payment";
import { formatDeadline, formatEventDay } from "@/lib/tournament-status";
import type { EntryPayment, Tournament } from "@/types";

export type PreviewView = "card" | "detail" | "done";
export type PreviewDevice = "pc" | "mobile";

const viewTabs: { id: PreviewView; label: string }[] = [
  { id: "card", label: "1 목록 카드" },
  { id: "detail", label: "2 상세·신청" },
  { id: "done", label: "3 완료 안내" },
];

const places: Record<string, { badge: string; views: PreviewView[] }> = {
  title: { badge: "카드·상세 공통", views: ["card", "detail", "done"] },
  status: { badge: "카드·상세 공통", views: ["card", "detail"] },
  summary: { badge: "상세 본문", views: ["detail"] },
  date: { badge: "카드·상세 공통", views: ["card", "detail"] },
  deadline: { badge: "카드·상세 공통", views: ["card", "detail"] },
  opens: { badge: "상세 정보", views: ["detail"] },
  event: { badge: "상세 정보", views: ["detail"] },
  place: { badge: "상세 정보", views: ["detail"] },
  fee: { badge: "상세 정보", views: ["detail"] },
  notice: { badge: "상세 안내", views: ["detail"] },
  cover: { badge: "목록 카드", views: ["card", "detail"] },
  background: { badge: "상세 배경", views: ["detail"] },
  gallery: { badge: "본문 사진", views: ["detail"] },
  public: { badge: "엔트리 확인", views: ["detail"] },
  sheet: { badge: "관리자 전용", views: [] },
  bankName: { badge: "결제 안내 박스", views: ["detail", "done"] },
  accountNumber: { badge: "결제 안내 박스", views: ["detail", "done"] },
  accountHolder: { badge: "결제 안내 박스", views: ["detail", "done"] },
  bankNote: { badge: "결제 안내 박스", views: ["detail", "done"] },
  paypalUrl: { badge: "결제 안내 박스", views: ["detail", "done"] },
  paypalEmail: { badge: "결제 안내 박스", views: ["detail", "done"] },
  paypalNote: { badge: "결제 안내 박스", views: ["detail", "done"] },
};

export function placeBadge(spot: string) {
  if (spot.startsWith("division-")) return "우측 신청 패널";
  if (spot.startsWith("extra-")) return "우측 신청 패널";
  return places[spot]?.badge ?? "";
}

export function viewsFor(spot: string): PreviewView[] {
  if (spot.startsWith("division-")) return ["detail", "done"];
  if (spot.startsWith("extra-")) return ["detail"];
  return places[spot]?.views ?? [];
}

export function PlaceBadge({ spot }: { spot: string }) {
  const label = placeBadge(spot);
  if (!label) return null;
  return (
    <span className="ml-2 inline-block border border-[#eaeaea] px-1.5 py-0.5 align-middle text-[10px] tracking-[0.04em] text-[#6d6d6d]">
      {label}
    </span>
  );
}

export function TournamentPreview({
  tournament,
  spot,
  view,
  device,
  onPick,
  onView,
  onDevice,
}: {
  tournament: Tournament;
  spot: string | null;
  view: PreviewView;
  device: PreviewDevice;
  onPick: (spot: string) => void;
  onView: (view: PreviewView) => void;
  onDevice: (device: PreviewDevice) => void;
}) {
  const scroller = useRef<HTMLDivElement>(null);
  const now = useNow();
  const storedEntries = useEntries();
  const [method, setMethod] = useState<EntryPayment["method"]>("bank");
  const [picked, setPicked] = useState<string[]>([]);
  const divisions = (tournament.divisions ?? []).filter((item) => item.label.trim() || item.krw > 0 || item.usd != null);
  const viewTournament = {
    ...tournament,
    status: registrationStatus(tournament, storedEntries ?? [], now, storedEntries != null),
  };

  useEffect(() => {
    if (!spot || !scroller.current) return;
    const node = scroller.current.querySelector(`[data-preview="${cssEscape(spot)}"]`);
    if (node instanceof HTMLElement) node.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [spot, view]);

  const quiet = spot === "sheet";

  return (
    <aside className="border border-[#eaeaea] bg-[#f7f7f7] lg:sticky lg:top-[12.25rem] lg:max-h-[calc(100vh-13.5rem)] lg:overflow-hidden">
      <div className="border-b border-[#eaeaea] bg-white px-4 py-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm font-medium">실시간 미리보기</p>
          <div className="flex gap-1" role="group" aria-label="미리보기 너비">
            {(
              [
                ["pc", "PC"],
                ["mobile", "모바일"],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                aria-pressed={device === id}
                onClick={() => onDevice(id)}
                className={device === id ? "bg-[#111111] px-2.5 py-1 text-[11px] text-white" : "border border-[#111111] px-2.5 py-1 text-[11px]"}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
        <div className="mt-3 flex flex-wrap gap-1" role="tablist" aria-label="미리보기 화면">
          {viewTabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={view === tab.id}
              onClick={() => onView(tab.id)}
              className={view === tab.id ? "bg-[#111111] px-2.5 py-1.5 text-[11px] text-white" : "border border-[#eaeaea] px-2.5 py-1.5 text-[11px]"}
            >
              {tab.label}
            </button>
          ))}
        </div>
        <p className="mt-2 text-[11px] leading-5 text-[#8a8a8a]">입력칸을 누르면 위치가 표시됩니다. 미리보기를 누르면 그 입력칸으로 이동합니다.</p>
      </div>
      <div ref={scroller} className="max-h-[70vh] overflow-y-auto p-4 lg:max-h-[calc(100vh-22rem)]">
        {quiet ? (
          <p className="mb-3 border border-[#eaeaea] bg-white px-3 py-2 text-xs leading-5">
            시트 주소는 방문자 화면에 나오지 않습니다. 신청 내용만 시트로 전달되고, 4자리 비밀번호는 포함되지 않습니다.
          </p>
        ) : null}
        <div className={device === "mobile" ? "mx-auto w-[360px] max-w-full border border-[#111111] bg-white" : "bg-white"}>
          {view === "card" ? <CardView tournament={viewTournament} spot={spot} onPick={onPick} /> : null}
          {view === "detail" ? (
            <DetailView
              tournament={viewTournament}
              spot={spot}
              onPick={onPick}
              device={device}
              method={method}
              onMethod={setMethod}
              picked={picked}
              onPicked={setPicked}
              divisions={divisions}
            />
          ) : null}
          {view === "done" ? (
            <DoneView tournament={viewTournament} spot={spot} onPick={onPick} method={method} onMethod={setMethod} picked={picked} divisions={divisions} />
          ) : null}
        </div>
      </div>
    </aside>
  );
}

function CardView({ tournament, spot, onPick }: { tournament: Tournament; spot: string | null; onPick: (spot: string) => void }) {
  const deadline = formatDeadline(tournament.deadlineAt);
  return (
    <div className="p-4">
      <p className="text-[10px] tracking-[0.16em] text-[#8a8a8a]">대회 페이지 슬라이드</p>
      <Hot spot="cover" mark="카드 사진" active={spot} onPick={onPick} className="mt-3">
        <PhotoFrame src={tournament.coverImage} alt={tournament.title || "대회명"} />
      </Hot>
      <Hot spot="status" mark="카드 상태" active={spot} onPick={onPick} className="mt-4">
        <p className="text-[11px] tracking-[0.18em]">{tournament.status}</p>
      </Hot>
      <Hot spot="title" mark="카드 제목" active={spot} onPick={onPick} className="mt-2">
        <p className="text-xl font-medium">{tournament.title || <Empty>대회명</Empty>}</p>
      </Hot>
      <div className="mt-2 text-sm text-[#6d6d6d]">
        <Hot spot="date" mark="카드 일정" active={spot} onPick={onPick} className="inline">
          <span>{tournament.dateLabel || <Empty>일정</Empty>}</span>
        </Hot>
        <Hot spot="deadline" mark="카드 마감" active={spot} onPick={onPick} className="inline">
          <span>{deadline ? ` · 마감 ${deadline}` : <Empty> · 마감 미정</Empty>}</span>
        </Hot>
      </div>
    </div>
  );
}

function DetailView({
  tournament,
  spot,
  onPick,
  device,
  method,
  onMethod,
  picked,
  onPicked,
  divisions,
}: {
  tournament: Tournament;
  spot: string | null;
  onPick: (spot: string) => void;
  device: PreviewDevice;
  method: EntryPayment["method"];
  onMethod: (method: EntryPayment["method"]) => void;
  picked: string[];
  onPicked: (ids: string[]) => void;
  divisions: NonNullable<Tournament["divisions"]>;
}) {
  const payment = tournament.payment ?? emptyPayment();
  const storedEntries = useEntries();
  const scene = backdropImage(tournament.backgroundImage, tournament.coverImage);
  const hero = Boolean(scene);
  const heroSpot = tournament.backgroundImage?.trim() ? "background" : "cover";
  const photos = contentPhotos(tournament);
  const openPicked = picked.filter((id) => {
    const division = divisions.find((item) => item.id === id);
    if (!division) return false;
    if (storedEntries == null) return limitOf(division.capacityLimit) == null;
    return !divisionIsFull(division, divisionPaidCount(storedEntries, tournament.id, division.id));
  });
  const quote = quoteTotal(divisions, openPicked, method);
  const stacked = device === "mobile";

  return (
    <div>
      <p className="px-4 pt-4 text-[10px] tracking-[0.16em] text-[#8a8a8a]">대회 상세</p>
      <div className={`relative mt-3 overflow-hidden ${hero ? "min-h-56 bg-[#111111] text-white" : "px-4"}`}>
        {hero ? (
          <>
            <div className="absolute inset-0">
              <Hot spot={heroSpot} mark={heroSpot === "background" ? "배경 이미지" : "대표 사진"} active={spot} onPick={onPick} className="h-full">
                <AssetView src={scene} alt="" className="h-full w-full object-cover" />
              </Hot>
            </div>
            <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,rgba(17,17,17,0.18)_0%,rgba(17,17,17,0.08)_42%,rgba(17,17,17,0.78)_100%)]" />
          </>
        ) : null}
        <div className={`relative z-10 ${hero ? "flex min-h-56 flex-col justify-end p-4" : ""}`}>
          <Hot spot="status" mark="상세 상태" active={spot} onPick={onPick}>
            <p className={`text-[11px] tracking-[0.18em] ${hero ? "text-white/80" : ""}`}>{tournament.status}</p>
          </Hot>
          <Hot spot="title" mark="상세 제목" active={spot} onPick={onPick} className="mt-2">
            <h2 className="text-2xl font-medium tracking-tight">{tournament.title || <Empty>대회명</Empty>}</h2>
          </Hot>
          <Hot spot="summary" mark="상세 설명" active={spot} onPick={onPick} className="mt-3">
            <p className={`text-sm leading-6 ${hero ? "text-white/85" : "text-[#6d6d6d]"}`}>{tournament.summary || <Empty>한 줄 설명</Empty>}</p>
          </Hot>
        </div>
      </div>
      <div className={stacked ? "p-4" : "grid grid-cols-[minmax(0,1fr)_220px] gap-4 p-4"}>
      <div>
        <dl className="space-y-2 text-sm">
          <Fact spot="date" mark="상세 일정" label="일정" value={tournament.dateLabel} active={spot} onPick={onPick} />
          <Fact spot="opens" mark="엔트리 시작" label="엔트리 시작" value={formatDeadline(tournament.entryOpensAt)} active={spot} onPick={onPick} />
          <Fact spot="deadline" mark="엔트리 마감" label="엔트리 마감" value={formatDeadline(tournament.deadlineAt)} active={spot} onPick={onPick} />
          <Fact spot="event" mark="대회일" label="대회일" value={formatEventDay(tournament.eventAt)} active={spot} onPick={onPick} />
          <Fact spot="place" mark="장소" label="장소" value={tournament.place} active={spot} onPick={onPick} />
        </dl>
        <Hot spot="notice" mark="상세 안내" active={spot} onPick={onPick} className="mt-4">
          <p className="text-sm leading-6">{tournament.notice || <Empty>안내 문구</Empty>}</p>
        </Hot>
        <div className="mt-4 space-y-3">
          {photos.length === 0 && !hero ? (
            <Hot spot="cover" mark="대표 사진" active={spot} onPick={onPick}>
              <div className="flex aspect-[3/4] items-end bg-[#f7f7f7] p-4">
                <p className="text-2xl font-medium">{tournament.title || "대회명"}</p>
              </div>
            </Hot>
          ) : (
            photos.map((src, index) => (
              <Hot key={`${src}-${index}`} spot="gallery" mark="본문 사진" active={spot} onPick={onPick}>
                <AssetView src={src} alt="" className="block h-auto w-full bg-[#f7f7f7] object-contain" />
              </Hot>
            ))
          )}
        </div>
      </div>
      <div className={stacked ? "mt-6 border-t border-[#eaeaea] pt-4" : "border-l border-[#eaeaea] pl-4"}>
        <p className="text-[10px] tracking-[0.16em] text-[#8a8a8a]">우측 신청 패널</p>
        <h3 className="mt-2 text-base font-medium">엔트리 신청</h3>
        {tournament.status === "마감" || tournament.status === "종료" || tournament.status === "예정" ? (
          <p className="mt-3 border border-[#111111] bg-[#f7f7f7] p-3 text-xs leading-5">
            {tournament.status === "예정"
              ? "엔트리 시작 전이라 신청이 닫혀 있습니다."
              : tournament.status === "종료"
                ? "종료된 대회입니다."
                : "모집 마감입니다. 새 신청은 받지 않습니다."}
          </p>
        ) : null}
        <p className="mt-1 text-xs leading-5 text-[#8a8a8a]">이름, 영문명, 연락처, 이메일, 비밀번호 4자리, 카드번호는 공통입니다.</p>
        <div className="mt-3 space-y-2 text-xs text-[#b5b5b5]">
          <p className="border-b border-[#eaeaea] py-2">이름 · 예시</p>
          <p className="border-b border-[#eaeaea] py-2">영문명 · 예시</p>
          <p className="border-b border-[#eaeaea] py-2">연락처 · 예시</p>
          <p className="border-b border-[#eaeaea] py-2">이메일 · 예시</p>
          <p className="border-b border-[#eaeaea] py-2">비밀번호 4자리 · 예시</p>
          <p className="border-b border-[#eaeaea] py-2">카드번호 · 예시</p>
        </div>
        {tournament.extraFields.length === 0 ? (
          <p className="mt-3 text-xs text-[#8a8a8a]">추가 항목이 없습니다.</p>
        ) : (
          tournament.extraFields.map((field, index) => (
            <Hot key={field.id} spot={`extra-${field.id}`} mark="신청 항목" active={spot} onPick={onPick} className="mt-3">
              <p className="text-xs">
                {String(index + 1).padStart(2, "0")} {field.label || "질문"}
                {field.required ? " · 필수" : ""}
              </p>
              <p className="mt-1 border-b border-[#eaeaea] py-1 text-xs text-[#b5b5b5]">
                {field.options?.filter(Boolean).join(" / ") || (field.multiline ? "긴 글" : "텍스트")}
              </p>
            </Hot>
          ))
        )}
        <div className="mt-4 border-t border-[#eaeaea] pt-3">
          <p className="text-xs font-medium">참가 부문</p>
          {divisions.length === 0 ? <p className="mt-2 text-xs text-[#8a8a8a]">부문을 추가하면 여기에 금액이 나옵니다.</p> : null}
          {divisions.map((division) => {
            const full = storedEntries != null && divisionIsFull(division, divisionPaidCount(storedEntries, tournament.id, division.id));
            const locked = full || (storedEntries == null && limitOf(division.capacityLimit) != null);
            const on = picked.includes(division.id) && !locked;
            const price = method === "paypal" ? (division.usd == null ? "USD 없음" : formatMoney("USD", division.usd)) : formatMoney("KRW", division.krw);
            return (
              <Hot key={division.id} spot={`division-${division.id}`} mark="참가 부문" active={spot} onPick={onPick} className="mt-2">
                {locked ? (
                  <div className="flex items-center justify-between gap-2 text-xs text-[#8a8a8a]" aria-disabled="true">
                    <span>
                      {division.label || "부문명"}
                      {full ? " · 마감" : " · 확인 중"}
                    </span>
                    <span>{price}</span>
                  </div>
                ) : (
                  <label className="flex items-center justify-between gap-2 text-xs">
                    <span className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={on}
                        onClick={(event) => event.stopPropagation()}
                        onChange={() => onPicked(on ? picked.filter((id) => id !== division.id) : [...picked, division.id])}
                      />
                      {division.label || "부문명"}
                    </span>
                    <span>{price}</span>
                  </label>
                )}
              </Hot>
            );
          })}
        </div>
        <MethodSwitch method={method} onMethod={onMethod} />
        <div className="mt-3 border border-[#111111] p-3">
          <p className="text-[10px] tracking-[0.14em] text-[#8a8a8a]">총 결제 금액</p>
          <p className="mt-1 text-xl font-medium">{formatMoney(quote.currency, quote.amount)}</p>
        </div>
        {method === "bank" ? (
          <PayBox>
            <PayLine spot="bankName" mark="은행명" label="은행" value={payment.bankName} active={spot} onPick={onPick} />
            <PayLine spot="accountHolder" mark="예금주" label="예금주" value={payment.accountHolder} active={spot} onPick={onPick} />
            <PayLine spot="accountNumber" mark="계좌번호" label="계좌번호" value={payment.accountNumber} active={spot} onPick={onPick} />
            <PayLine spot="bankNote" mark="계좌 안내" label="안내" value={payment.bankNote} active={spot} onPick={onPick} />
          </PayBox>
        ) : (
          <PayBox>
            <PayLine spot="paypalUrl" mark="PayPal 링크" label="결제 링크" value={payment.paypalUrl} active={spot} onPick={onPick} />
            <PayLine spot="paypalEmail" mark="PayPal 이메일" label="수취 이메일" value={payment.paypalEmail} active={spot} onPick={onPick} />
            <PayLine spot="paypalNote" mark="PayPal 안내" label="안내" value={payment.paypalNote} active={spot} onPick={onPick} />
          </PayBox>
        )}
        <Hot spot="public" mark="엔트리 확인" active={spot} onPick={onPick} className="mt-4">
          <p className="text-[10px] tracking-[0.14em] text-[#8a8a8a]">엔트리 확인에 보이는 항목</p>
          <p className="mt-2 text-xs leading-5">{publicLabels(tournament).join(" · ") || "이름 · 입금"}</p>
        </Hot>
      </div>
      </div>
    </div>
  );
}

function DoneView({
  tournament,
  spot,
  onPick,
  method,
  onMethod,
  picked,
  divisions,
}: {
  tournament: Tournament;
  spot: string | null;
  onPick: (spot: string) => void;
  method: EntryPayment["method"];
  onMethod: (method: EntryPayment["method"]) => void;
  picked: string[];
  divisions: NonNullable<Tournament["divisions"]>;
}) {
  const payment = tournament.payment ?? emptyPayment();
  const quote = quoteTotal(divisions, picked.length > 0 ? picked : divisions.slice(0, 1).map((item) => item.id), method);
  const title = tournament.title || "대회";
  return (
    <div className="p-4">
      <p className="text-[10px] tracking-[0.16em] text-[#8a8a8a]">신청 저장 직후</p>
      <p className="mt-4 text-[11px] tracking-[0.18em]">엔트리가 접수되었습니다</p>
      <Hot spot="title" mark="완료 안내" active={spot} onPick={onPick} className="mt-3">
        <h2 className="text-lg font-medium leading-snug">홍길동님, {title} 엔트리가 접수되었습니다. 엔트리 확인에서 접수와 입금 여부를 볼 수 있습니다.</h2>
      </Hot>
      <p className="mt-2 text-[11px] text-[#8a8a8a]">이름은 미리보기 예시입니다. 비밀번호는 이 카드에 나오지 않습니다.</p>
      <MethodSwitch method={method} onMethod={onMethod} />
      {divisions.length === 0 ? (
        <p className="mt-4 border border-[#eaeaea] p-3 text-xs leading-5">참가 부문이 없으면 결제 카드 없이 접수 안내만 나옵니다.</p>
      ) : (
        <div className="mt-4 border border-[#111111] p-3 text-sm">
          <p className="text-[10px] tracking-[0.14em] text-[#8a8a8a]">총 결제 금액</p>
          <p className="mt-1 text-2xl font-medium">{formatMoney(quote.currency, quote.amount)}</p>
          <p className="mt-2 text-xs">{method === "paypal" ? "해외 PayPal" : "국내 계좌이체"}</p>
          <ul className="mt-2 space-y-1">
            {quote.lines.map((line) => (
              <li key={line.id}>
                <Hot spot={`division-${line.id}`} mark="완료 부문" active={spot} onPick={onPick}>
                  <span className="flex justify-between gap-3 text-xs">
                    <span>{line.label}</span>
                    <span>{formatMoney(quote.currency, line.amount)}</span>
                  </span>
                </Hot>
              </li>
            ))}
          </ul>
          {method === "bank" ? (
            <div className="mt-3 space-y-2 border-t border-[#eaeaea] pt-3">
              <PayLine spot="bankName" mark="은행명" label="은행" value={payment.bankName} active={spot} onPick={onPick} />
              <PayLine spot="accountHolder" mark="예금주" label="예금주" value={payment.accountHolder} active={spot} onPick={onPick} />
              <PayLine spot="accountNumber" mark="계좌번호" label="계좌번호" value={payment.accountNumber} active={spot} onPick={onPick} />
              <PayLine spot="bankNote" mark="계좌 안내" label="안내" value={payment.bankNote} active={spot} onPick={onPick} />
              <p className="text-xs">입금자명 · 예시</p>
              <p className="text-xs font-medium">미입금</p>
            </div>
          ) : (
            <div className="mt-3 space-y-2 border-t border-[#eaeaea] pt-3">
              <PayLine spot="paypalEmail" mark="PayPal 이메일" label="수취 이메일" value={payment.paypalEmail} active={spot} onPick={onPick} />
              <PayLine spot="paypalUrl" mark="PayPal 링크" label="결제 링크" value={payment.paypalUrl} active={spot} onPick={onPick} />
              <PayLine spot="paypalNote" mark="PayPal 안내" label="안내" value={payment.paypalNote} active={spot} onPick={onPick} />
              <p className="text-xs">결제자 · 예시</p>
              <p className="text-xs font-medium">미입금</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function MethodSwitch({ method, onMethod }: { method: EntryPayment["method"]; onMethod: (method: EntryPayment["method"]) => void }) {
  return (
    <div className="mt-3 grid grid-cols-2 gap-1">
      {(
        [
          ["bank", "계좌이체"],
          ["paypal", "PayPal"],
        ] as const
      ).map(([id, label]) => (
        <button
          key={id}
          type="button"
          onClick={() => onMethod(id)}
          className={method === id ? "bg-[#111111] px-2 py-2 text-[11px] text-white" : "border border-[#eaeaea] px-2 py-2 text-[11px]"}
        >
          {label}
        </button>
      ))}
    </div>
  );
}

function Fact({
  spot,
  mark,
  label,
  value,
  active,
  onPick,
}: {
  spot: string;
  mark: string;
  label: string;
  value: string;
  active: string | null;
  onPick: (spot: string) => void;
}) {
  return (
    <Hot spot={spot} mark={mark} active={active} onPick={onPick}>
      <div className="flex justify-between gap-3 border-b border-[#eaeaea] pb-2">
        <dt className="text-[#8a8a8a]">{label}</dt>
        <dd className="text-right">{value || <Empty>미입력</Empty>}</dd>
      </div>
    </Hot>
  );
}

function PayBox({ children }: { children: ReactNode }) {
  return <div className="mt-3 space-y-2 border border-[#eaeaea] bg-[#f7f7f7] p-3">{children}</div>;
}

function PayLine({
  spot,
  mark,
  label,
  value,
  active,
  onPick,
}: {
  spot: string;
  mark: string;
  label: string;
  value: string;
  active: string | null;
  onPick: (spot: string) => void;
}) {
  return (
    <Hot spot={spot} mark={mark} active={active} onPick={onPick}>
      <p className="text-[10px] text-[#8a8a8a]">{label}</p>
      <p className="break-all text-xs">{value || <Empty>안내 전</Empty>}</p>
    </Hot>
  );
}

function Hot({
  spot,
  mark,
  active,
  onPick,
  className,
  children,
}: {
  spot: string;
  mark: string;
  active: string | null;
  onPick: (spot: string) => void;
  className?: string;
  children: ReactNode;
}) {
  const on = active === spot;
  return (
    <div
      data-preview={spot}
      role="button"
      tabIndex={0}
      onClick={() => onPick(spot)}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          onPick(spot);
        }
      }}
      className={`relative cursor-pointer text-left ${on ? "outline outline-1 outline-[#111111] outline-offset-2" : ""} ${className ?? ""}`}
    >
      {on ? <span className="absolute -top-2 left-1 z-10 bg-[#111111] px-1.5 py-0.5 text-[10px] tracking-[0.06em] text-white">{mark}</span> : null}
      {children}
    </div>
  );
}

function Empty({ children }: { children: ReactNode }) {
  return <span className="text-[#b5b5b5]">{children}</span>;
}

function contentPhotos(tournament: Tournament) {
  const cover = tournament.coverImage?.trim();
  const background = tournament.backgroundImage?.trim();
  const list = [...(tournament.gallery ?? []), tournament.detailImage];
  return list.filter((item, index): item is string => Boolean(item) && item !== cover && item !== background && list.indexOf(item) === index);
}

function publicLabels(tournament: Tournament) {
  const names: Record<string, string> = { divisions: "참가 부문", name: "이름", englishName: "영문명", phone: "연락처", email: "이메일", card: "카드번호", paid: "입금" };
  const selected = tournament.publicFields?.length ? tournament.publicFields : ["divisions", "name", "paid"];
  return selected.map((key) => names[key] ?? tournament.extraFields.find((field) => field.id === key)?.label ?? key);
}

function cssEscape(value: string) {
  return window.CSS?.escape ? window.CSS.escape(value) : value.replace(/[^a-zA-Z0-9_-]/g, "\\$&");
}
