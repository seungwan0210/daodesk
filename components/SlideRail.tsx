"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { useLocale } from "@/components/useLocale";

type RailState = {
  progress: number;
  start: boolean;
  end: boolean;
  index: number;
  total: number;
  canScroll: boolean;
};

const still: RailState = { progress: 1, start: true, end: true, index: 1, total: 0, canScroll: false };

export function SlideRail({ children }: { children: ReactNode }) {
  const { t } = useLocale();
  const scroller = useRef<HTMLUListElement>(null);
  const [rail, setRail] = useState<RailState>(still);

  function sync() {
    const node = scroller.current;
    if (!node) return;
    const max = node.scrollWidth - node.clientWidth;
    const items = [...node.children] as HTMLElement[];
    const gap = Number.parseFloat(getComputedStyle(node).columnGap || "0") || 0;
    const step = Math.max((items[0]?.offsetWidth ?? 0) + gap, 1);
    const index = max <= 1 ? 1 : Math.min(items.length, Math.round(node.scrollLeft / step) + 1);
    setRail({
      progress: max <= 1 ? 1 : node.scrollLeft / max,
      start: node.scrollLeft <= 2,
      end: max <= 1 || node.scrollLeft >= max - 2,
      index,
      total: items.length,
      canScroll: max > 1,
    });
  }

  useEffect(() => {
    sync();
    const node = scroller.current;
    if (!node) return;
    const observer = new ResizeObserver(sync);
    observer.observe(node);
    return () => observer.disconnect();
  }, [children]);

  function move(direction: number) {
    const node = scroller.current;
    if (!node) return;
    const card = node.querySelector("li");
    const gap = Number.parseFloat(getComputedStyle(node).columnGap || "0") || 0;
    const distance = (card?.getBoundingClientRect().width ?? node.clientWidth * 0.7) + gap;
    node.scrollBy({ left: direction * distance, behavior: "smooth" });
  }

  return (
    <div>
      <div className="relative">
        <ul ref={scroller} onScroll={sync} className="slide-rail flex snap-x snap-mandatory gap-5 overflow-x-auto sm:gap-6">
          {children}
        </ul>
        {rail.canScroll && !rail.start ? <EdgeFade side="left" /> : null}
        {rail.canScroll && !rail.end ? <EdgeFade side="right" /> : null}
        {rail.canScroll && !rail.start ? <ArrowButton label={t.labels.previous} direction="left" onClick={() => move(-1)} /> : null}
        {rail.canScroll && !rail.end ? <ArrowButton label={t.labels.next} direction="right" onClick={() => move(1)} /> : null}
      </div>
      {rail.canScroll ? (
        <div className="mt-6 flex items-center gap-4">
          <div className="relative h-px flex-1 bg-[#eaeaea]" aria-hidden>
            <div
              className="absolute top-1/2 h-px w-14 -translate-y-1/2 bg-[#111111] transition-[left] duration-300"
              style={{ left: `calc(${rail.progress} * (100% - 3.5rem))` }}
            />
          </div>
          <p className="text-[11px] tracking-[0.16em] text-[#8a8a8a]">
            {String(rail.index).padStart(2, "0")} / {String(rail.total).padStart(2, "0")}
          </p>
        </div>
      ) : null}
    </div>
  );
}

function EdgeFade({ side }: { side: "left" | "right" }) {
  const place = side === "left" ? "left-0 bg-gradient-to-r" : "right-0 bg-gradient-to-l";
  return <div className={`pointer-events-none absolute inset-y-0 z-10 w-16 sm:w-24 ${place} from-white to-transparent`} />;
}

function ArrowButton({
  label,
  direction,
  onClick,
}: {
  label: string;
  direction: "left" | "right";
  onClick: () => void;
}) {
  const place = direction === "left" ? "left-2 sm:left-3" : "right-2 sm:right-3";
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className={`absolute top-1/2 z-20 inline-flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-[#eaeaea] bg-white text-[#111111] transition hover:border-[#111111] ${place}`}
    >
      <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden>
        <path
          d={direction === "left" ? "M14.5 5.5 8 12l6.5 6.5" : "M9.5 5.5 16 12l-6.5 6.5"}
          fill="none"
          stroke="currentColor"
          strokeWidth="1.2"
        />
      </svg>
    </button>
  );
}
