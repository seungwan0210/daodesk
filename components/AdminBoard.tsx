"use client";

import { useState } from "react";
import { CommunityStudio } from "@/components/admin/CommunityStudio";
import { EntryDesk } from "@/components/admin/EntryDesk";
import { MainStudio } from "@/components/admin/MainStudio";
import { NewsStudio } from "@/components/admin/NewsStudio";
import { OverviewStudio } from "@/components/admin/OverviewStudio";
import { TournamentStudio, type AdminPanel } from "@/components/admin/TournamentStudio";
import { VenueStudio } from "@/components/admin/VenueStudio";

const zones = [
  ["list", "대회"],
  ["settle", "엔트리"],
  ["sketches", "스케치"],
  ["home", "홈·영상"],
  ["overview", "오버뷰"],
  ["news", "소식"],
  ["venue", "매장 안내"],
  ["community", "커뮤니티"],
] as const;

type Zone = (typeof zones)[number][0];

export function AdminBoard() {
  const [zone, setZone] = useState<Zone>("list");
  const [panel, setPanel] = useState<AdminPanel>(null);
  const inDetail = panel !== null && (zone === "list" || zone === "sketches");

  function chooseZone(next: Zone) {
    setZone(next);
    setPanel(null);
    window.scrollTo({ top: 0 });
  }

  return (
    <div className="pb-16">
      <div
        id="admin-top"
        className="sticky top-[8.75rem] z-30 -mx-4 border-b border-[#eaeaea] bg-white px-4 py-3 sm:-mx-8 sm:px-8 lg:top-[7.75rem]"
      >
        <div className="flex flex-wrap items-center gap-3">
          {inDetail ? (
            <button
              type="button"
              className="border border-[#111111] px-3 py-2 text-xs tracking-[0.12em]"
              onClick={() => setPanel(null)}
            >
              ← 목록으로
            </button>
          ) : (
            <div className="scroll-strip flex gap-2 overflow-x-auto" role="tablist" aria-label="관리자">
              {zones.map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={zone === id}
                  onClick={() => chooseZone(id)}
                  className={
                    zone === id
                      ? "shrink-0 bg-[#111111] px-3 py-2 text-sm text-white"
                      : "shrink-0 border border-[#111111] px-3 py-2 text-sm text-[#111111]"
                  }
                >
                  {label}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      <p className="pt-6 text-xs leading-5 text-[#8a8a8a]">
        대회, 소식, 업장, 영상, 로고는 이 브라우저의 localStorage와 IndexedDB에만 저장됩니다. 다른 기기나 다른 브라우저에는 자동으로 옮겨지지 않습니다. 엔트리도 이 브라우저에 먼저 남고, 시트 주소가 있으면 보내기를 시도합니다. 시트 응답은 화면에서 확인할 수 없습니다.
      </p>
      <div className="pt-6">
        {zone === "list" || zone === "sketches" ? (
          <TournamentStudio mode={zone === "sketches" ? "sketches" : "manage"} panel={panel} onPanel={setPanel} />
        ) : null}
        {zone === "settle" ? <EntryDesk /> : null}
        {zone === "home" ? <MainStudio /> : null}
        {zone === "overview" ? <OverviewStudio /> : null}
        {zone === "news" ? <NewsStudio /> : null}
        {zone === "venue" ? <VenueStudio /> : null}
        {zone === "community" ? <CommunityStudio /> : null}
      </div>
    </div>
  );
}
