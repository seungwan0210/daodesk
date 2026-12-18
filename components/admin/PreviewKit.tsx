"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

export type KitDevice = "pc" | "mobile";

export type SpotPlace<V extends string> = { badge: string; views: V[] };

export function SpotBadge({ label }: { label: string }) {
  if (!label) return null;
  return (
    <span className="ml-2 inline-block border border-[#eaeaea] px-1.5 py-0.5 align-middle text-[10px] tracking-[0.04em] text-[#6d6d6d]">
      {label}
    </span>
  );
}

export function useSpotLink<V extends string>(places: Record<string, SpotPlace<V>>, firstView: V) {
  const formRef = useRef<HTMLElement>(null);
  const [spot, setSpot] = useState<string | null>(null);
  const [view, setView] = useState<V>(firstView);
  const [device, setDevice] = useState<KitDevice>("pc");

  function show(next: string) {
    setSpot(next);
    setView((current) => {
      const views = places[next]?.views ?? [];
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
      if (next) show(next);
    };
    node.addEventListener("focusin", onFocusIn);
    return () => node.removeEventListener("focusin", onFocusIn);
  });

  function pick(next: string) {
    show(next);
    window.setTimeout(() => {
      const node = document.getElementById(`editor-spot-${next}`);
      node?.scrollIntoView({ block: "center", behavior: "smooth" });
      const field = node?.querySelector("input, textarea, select");
      if (field instanceof HTMLElement) field.focus({ preventScroll: true });
    }, 60);
  }

  return { formRef, spot, view, setView, device, setDevice, pick };
}

export function PreviewShell<V extends string>({
  title,
  tabs,
  view,
  device,
  spot,
  onView,
  onDevice,
  children,
}: {
  title: string;
  tabs: { id: V; label: string }[];
  view: V;
  device: KitDevice;
  spot: string | null;
  onView: (view: V) => void;
  onDevice: (device: KitDevice) => void;
  children: ReactNode;
}) {
  const scroller = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!spot || !scroller.current) return;
    const node = scroller.current.querySelector(`[data-preview="${cssEscape(spot)}"]`);
    if (node instanceof HTMLElement) node.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [spot, view]);

  return (
    <aside className="border border-[#eaeaea] bg-[#f7f7f7] lg:flex lg:min-h-0 lg:flex-1 lg:flex-col lg:overflow-hidden">
      <div className="shrink-0 border-b border-[#eaeaea] bg-white px-4 py-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm font-medium">{title}</p>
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
        {tabs.length > 1 ? (
          <div className="mt-3 flex flex-wrap gap-1" role="tablist" aria-label="미리보기 화면">
            {tabs.map((tab) => (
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
        ) : null}
        <p className="mt-2 text-[11px] leading-5 text-[#8a8a8a]">입력칸을 누르면 위치가 표시됩니다. 미리보기를 누르면 그 입력칸으로 이동합니다. 저장 전에도 바로 반영됩니다.</p>
      </div>
      <div ref={scroller} className="max-h-[70vh] overflow-y-auto p-4 lg:max-h-none lg:min-h-0 lg:flex-1">
        <div className={device === "mobile" ? "mx-auto w-[360px] max-w-full border border-[#111111] bg-white" : "bg-white"}>{children}</div>
      </div>
    </aside>
  );
}

export function Hot({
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
      onClick={(event) => {
        event.preventDefault();
        onPick(spot);
      }}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          onPick(spot);
        }
      }}
      className={`relative cursor-pointer ${on ? "outline outline-1 outline-[#111111] outline-offset-2" : ""} ${className ?? ""}`}
    >
      {on ? <span className="absolute -top-2 left-1 z-10 bg-[#111111] px-1.5 py-0.5 text-[10px] tracking-[0.06em] text-white">{mark}</span> : null}
      {children}
    </div>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <span className="text-[#b5b5b5]">{children}</span>;
}

function cssEscape(value: string) {
  return window.CSS?.escape ? window.CSS.escape(value) : value.replace(/[^a-zA-Z0-9_-]/g, "\\$&");
}
