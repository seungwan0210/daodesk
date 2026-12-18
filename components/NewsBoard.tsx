"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AssetView } from "@/components/AssetView";
import { Placeholder } from "@/components/Placeholder";
import { primaryButtonClass } from "@/components/formStyles";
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
    <div className="py-8 sm:py-14">
      <h1 className="text-center text-3xl font-medium tracking-tight">{t.nav.news}</h1>
      <ul className="mt-8 grid gap-4 lg:grid-cols-3">
        {posts.map((item) => (
          <li key={item.id} className="h-full">
            <NewsCard item={item} category={t.categories[item.category]} action={t.home.learnMore} />
          </li>
        ))}
      </ul>
    </div>
  );
}

function NewsCard({ item, category, action }: { item: NewsPost; category: string; action: string }) {
  return (
    <Link href={`/news/${item.id}`} className="flex h-full flex-col rounded-[22px] bg-[#f5f5f7] px-5 pb-6 pt-6 text-center">
      <p className="text-xs text-[#6e6e73]">{category}</p>
      <p className="mt-2 line-clamp-2 min-h-[3.25rem] text-xl font-medium leading-snug">{item.title}</p>
      <p className="mt-2 line-clamp-1 min-h-[1.25rem] text-sm text-[#6e6e73]">{item.date}</p>
      <div className="relative mt-6 aspect-video overflow-hidden bg-[#ececf0]">
        {item.image ? (
          <AssetView src={item.image} alt={item.title} className="absolute inset-0 h-full w-full object-cover object-center" />
        ) : (
          <Placeholder label={item.title} className="absolute inset-0" />
        )}
      </div>
      <p className="mt-4 line-clamp-2 min-h-[3rem] text-sm leading-6 text-[#6e6e73]">{item.summary}</p>
      <span className="mt-auto flex justify-center pt-6">
        <span className={primaryButtonClass}>{action}</span>
      </span>
    </Link>
  );
}
