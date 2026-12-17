"use client";

import { useState } from "react";
import { CommunityStudio } from "@/components/admin/CommunityStudio";
import { EntryDesk } from "@/components/admin/EntryDesk";
import { MainStudio } from "@/components/admin/MainStudio";
import { NewsStudio } from "@/components/admin/NewsStudio";
import { TournamentStudio, type AdminPanel } from "@/components/admin/TournamentStudio";
import { VenueStudio } from "@/components/admin/VenueStudio";

const zones = [
  ["list", "대회"],
  ["settle", "엔트리"],
  ["sketches", "스케치"],
  ["home", "홈·영상"],
  ["news", "소식"],
  ["venue", "업장"],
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

      <div className="pt-8">
        {zone === "list" || zone === "sketches" ? (
          <TournamentStudio mode={zone === "sketches" ? "sketches" : "manage"} panel={panel} onPanel={setPanel} />
        ) : null}
        {zone === "settle" ? <EntryDesk /> : null}
        {zone === "home" ? <MainStudio /> : null}
        {zone === "news" ? <NewsStudio /> : null}
        {zone === "venue" ? <VenueStudio /> : null}
        {zone === "community" ? <CommunityStudio /> : null}
      </div>
    </div>
  );
}
