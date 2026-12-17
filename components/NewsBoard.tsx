"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AssetView } from "@/components/AssetView";
import { FadeUp } from "@/components/FadeUp";
import { useLocale } from "@/components/useLocale";
import { useSiteSettings } from "@/components/useSiteSettings";
import { catalogNews, catalogSampleNews } from "@/lib/catalog";
import { NEWS_EVENT } from "@/lib/news-store";
import type { NewsPost } from "@/types";

export function NewsBoard() {
  const [ready, setReady] = useState(false);
  const { settings } = useSiteSettings();
  const { locale, t } = useLocale();

  useEffect(() => {
    const sync = () => setReady(true);
    sync();
    window.addEventListener(NEWS_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(NEWS_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  const posts = ready ? catalogNews(settings, locale) : catalogSampleNews(settings, locale);

  return (
    <FadeUp className="py-8 sm:py-16">
      <h1 className="text-4xl font-medium tracking-tight">{t.nav.news}</h1>
      <ul className="mt-14 grid gap-x-8 gap-y-16 sm:grid-cols-2 lg:grid-cols-3">
        {posts.map((item) => (
          <li key={item.id}>
            <NewsCard item={item} category={t.categories[item.category]} />
          </li>
        ))}
      </ul>
    </FadeUp>
  );
}

function NewsCard({ item, category }: { item: NewsPost; category: string }) {
  const tags = (item.tags ?? []).map((tag) => tag.replace(/^#+/, "").trim()).filter(Boolean);
  return (
    <Link href={`/news/${item.id}`} className="group block">
      <div className="news-cover relative aspect-video">
        {item.image ? (
          <AssetView src={item.image} alt="" className="absolute inset-0 h-full w-full" />
        ) : null}
      </div>
      <div className="mt-5 flex items-center gap-3 text-[11px] tracking-[0.14em] text-[#8a8a8a]">
        <span>{item.date}</span>
        <span className="bg-[#f7f7f7] px-2 py-1 text-[#111111]">{category}</span>
      </div>
      <p className="mt-3 text-xl font-semibold leading-snug tracking-tight">{item.title}</p>
      {item.summary ? <p className="mt-3 line-clamp-2 text-sm leading-6 text-[#6d6d6d]">{item.summary}</p> : null}
      {tags.length > 0 ? (
        <p className="mt-4 text-xs tracking-wide text-[#8a8a8a]">{tags.map((tag) => `#${tag}`).join("  ")}</p>
      ) : null}
    </Link>
  );
}
