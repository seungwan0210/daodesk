"use client";

import type { ReactNode } from "react";
import { useAssetUrl } from "@/components/AssetView";

/** 전용 배경이 있으면 그 사진을, 없으면 썸네일이나 대표 사진을 씁니다. */
export function backdropImage(background?: string, fallback?: string) {
  return background?.trim() || fallback?.trim() || "";
}

export function HeroBackdrop({ src, children, after }: { src?: string; children: ReactNode; after?: ReactNode }) {
  const trimmed = src?.trim() ?? "";
  const url = useAssetUrl(trimmed);

  if (!trimmed) {
    return (
      <>
        <div className="pb-2 pt-10">{children}</div>
        {after}
      </>
    );
  }

  return (
    <div className="detail-scene">
      {url ? <img src={url} alt="" className="detail-wash" /> : null}
      <div className="detail-wash-fade" />
      <section className="hero-band text-white">
        {url ? <img src={url} alt="" /> : null}
        <div className="hero-shade" />
        <div className="relative z-10 mx-auto flex min-h-[22rem] w-full max-w-7xl flex-col justify-end px-4 py-8 sm:min-h-[36rem] sm:px-8 sm:py-12">
          {children}
        </div>
      </section>
      {after ? <div className="relative z-10">{after}</div> : null}
    </div>
  );
}
