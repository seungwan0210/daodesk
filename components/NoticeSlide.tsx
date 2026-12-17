"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useLocale } from "@/components/useLocale";
import type { Slide } from "@/lib/site-settings";

export function NoticeSlide({ slides }: { slides: Slide[] }) {
  const { t } = useLocale();
  const [index, setIndex] = useState(0);
  const count = slides.length;

  useEffect(() => {
    if (count < 2) return;
    const timer = window.setInterval(() => {
      setIndex((current) => (current + 1) % count);
    }, 4600);
    return () => window.clearInterval(timer);
  }, [count]);

  useEffect(() => {
    if (index >= count) setIndex(0);
  }, [count, index]);

  if (count === 0) return null;
  const slide = slides[index] ?? slides[0];
  const previous = () => setIndex((current) => (current - 1 + count) % count);
  const next = () => setIndex((current) => (current + 1) % count);

  return (
    <section className="rise border-b border-[#eaeaea]">
      <div className="flex items-center justify-between gap-6 py-4">
        <div className="min-w-0">
          <p className="text-[10px] tracking-[0.22em] text-[#8a8a8a]">
            {String(index + 1).padStart(2, "0")} / {String(count).padStart(2, "0")}
          </p>
          {slide.href ? (
            <Link href={slide.href} className="mt-1 block text-xl font-medium tracking-tight hover:underline sm:text-2xl">
              {slide.text}
            </Link>
          ) : (
            <p className="mt-1 text-xl font-medium tracking-tight sm:text-2xl">{slide.text}</p>
          )}
        </div>
        {count > 1 ? (
          <div className="flex shrink-0 gap-2">
            <button
              type="button"
              onClick={previous}
              aria-label={t.notice.previous}
              className="inline-flex h-9 w-9 items-center justify-center border border-[#eaeaea] transition hover:border-[#111111]"
            >
              <Arrow direction="left" />
            </button>
            <button
              type="button"
              onClick={next}
              aria-label={t.notice.next}
              className="inline-flex h-9 w-9 items-center justify-center border border-[#eaeaea] transition hover:border-[#111111]"
            >
              <Arrow direction="right" />
            </button>
          </div>
        ) : null}
      </div>
      {count > 1 ? (
        <div className="h-px bg-[#eaeaea]" aria-hidden>
          <div className="h-px bg-[#111111] transition-[width] duration-500" style={{ width: `${((index + 1) / count) * 100}%` }} />
        </div>
      ) : null}
    </section>
  );
}

function Arrow({ direction }: { direction: "left" | "right" }) {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden>
      <path
        d={direction === "left" ? "M14.5 5.5 8 12l6.5 6.5" : "M9.5 5.5 16 12l-6.5 6.5"}
        fill="none"
        stroke="currentColor"
        strokeWidth="1.2"
      />
    </svg>
  );
}
