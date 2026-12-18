"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AssetView } from "@/components/AssetView";
import { primaryButtonClass } from "@/components/formStyles";
import { useLocale } from "@/components/useLocale";
import { useSiteSettings } from "@/components/useSiteSettings";
import { localizeNews } from "@/lib/localize";
import { loadCustomNews } from "@/lib/news-store";
import { applyNewsOverrides } from "@/lib/site-settings";
import type { NewsLink, NewsPost } from "@/types";

export function NewsArticle({ id, source }: { id: string; source: NewsPost | null }) {
  const { locale, t } = useLocale();
  const { settings } = useSiteSettings();
  const [custom, setCustom] = useState<NewsPost | null>(null);
  const [checked, setChecked] = useState(Boolean(source));

  useEffect(() => {
    if (source) return;
    setCustom(loadCustomNews().find((item) => item.id === id) ?? null);
    setChecked(true);
  }, [id, source]);

  if (!checked) return null;

  const base = source ?? custom;
  if (!base) {
    return (
      <div className="py-16">
        <p className="text-2xl font-medium">{t.missing.news}</p>
        <Link href="/news" className="btn-secondary mt-6">
          {t.pages.backToNews}
        </Link>
      </div>
    );
  }

  const post = applyNewsOverrides([localizeNews(base, locale)], settings)[0];
  const images = (post.detailImages ?? []).filter((src) => src && src !== post.image && src !== post.backgroundImage);
  const facts = (post.facts ?? []).filter((item) => item.label.trim() || item.value.trim());
  const tags = (post.tags ?? []).map((tag) => tag.replace(/^#+/, "").trim()).filter(Boolean);
  const paragraphs = post.body.map((line) => line.trim()).filter(Boolean);

  return (
    <article className="py-8 sm:py-10">
      <Link href="/news" className="btn-secondary w-fit">
        {t.pages.backToNews}
      </Link>
      <div className="mt-6 flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <h1 className="text-3xl font-medium tracking-tight">{post.title}</h1>
        <p className="text-sm text-[#6e6e73]">{t.categories[post.category]}</p>
      </div>
      <p className="mt-2 text-sm text-[#6e6e73]">{post.date}</p>
      {post.summary ? <p className="mt-3 max-w-xl text-sm leading-6 text-[#6e6e73]">{post.summary}</p> : null}
      {tags.length > 0 ? <p className="mt-3 text-sm text-[#6e6e73]">{tags.map((tag) => `#${tag}`).join("  ")}</p> : null}
      <div className="mt-8 space-y-4">
        {post.image ? (
          <div className="overflow-hidden rounded-[22px] bg-[#f5f5f7] p-3">
            <AssetView src={post.image} alt={post.title} className="detail-photo block h-auto w-full" />
          </div>
        ) : null}
        {paragraphs.length > 0 ? (
          <div className="space-y-4 rounded-[22px] bg-[#f5f5f7] p-5 text-sm leading-7">
            {paragraphs.map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
          </div>
        ) : null}
        {facts.length > 0 || (post.link?.label && post.link.href) ? (
          <div className="rounded-[22px] bg-[#f5f5f7] p-5">
            {facts.length > 0 ? (
              <dl className="text-sm">
                {facts.map((item, index) => (
                  <div
                    key={item.id}
                    className={`grid gap-1 py-3 sm:grid-cols-[7rem_1fr] sm:gap-6 ${index === 0 ? "" : "border-t border-[#e5e5ea]"}`}
                  >
                    <dt className="text-[#6e6e73]">{item.label}</dt>
                    <dd className="whitespace-pre-line leading-6">{item.value}</dd>
                  </div>
                ))}
              </dl>
            ) : null}
            <NewsCta link={post.link} className={facts.length > 0 ? "mt-4" : ""} />
          </div>
        ) : null}
        {images.map((src) => (
          <div key={src} className="overflow-hidden rounded-[22px] bg-[#f5f5f7] p-3">
            <AssetView src={src} alt="" className="detail-photo block h-auto w-full" />
          </div>
        ))}
      </div>
    </article>
  );
}

function NewsCta({ link, className = "" }: { link?: NewsLink; className?: string }) {
  const label = link?.label.trim() ?? "";
  const href = link?.href.trim() ?? "";
  if (!label || !href) return null;
  const external = /^https?:\/\//.test(href);
  if (external) {
    return (
      <a href={href} target="_blank" rel="noreferrer" className={`inline-block ${primaryButtonClass} ${className}`}>
        {label}
      </a>
    );
  }
  return (
    <Link href={href} className={`inline-block ${primaryButtonClass} ${className}`}>
      {label}
    </Link>
  );
}
