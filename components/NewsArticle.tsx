"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AssetView } from "@/components/AssetView";
import { FadeUp } from "@/components/FadeUp";
import { backdropImage, HeroBackdrop } from "@/components/HeroBackdrop";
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
        <Link href="/news" className="mt-6 inline-block text-sm hover:underline">
          {t.pages.backToNews}
        </Link>
      </div>
    );
  }

  const post = applyNewsOverrides([localizeNews(base, locale)], settings)[0];
  const scene = backdropImage(post.backgroundImage, post.image);
  const hero = Boolean(scene);
  const images = (post.detailImages ?? []).filter((src) => src && src !== post.image && src !== post.backgroundImage);
  const facts = (post.facts ?? []).filter((item) => item.label.trim() || item.value.trim());
  const tags = (post.tags ?? []).map((tag) => tag.replace(/^#+/, "").trim()).filter(Boolean);

  return (
    <article className="pb-20">
      <HeroBackdrop
        src={scene}
        after={
          <>
      <FadeUp className="mx-auto mt-12 max-w-3xl">
        <div className="space-y-6 text-sm leading-8">
          {post.body.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
        </div>
      </FadeUp>
      {facts.length > 0 || post.link?.label ? (
        <FadeUp className="mx-auto mt-16 max-w-3xl border-l-4 border-[#111111] py-2 pl-6 sm:pl-8">
          {facts.length > 0 ? (
            <dl>
              {facts.map((item) => (
                <div key={item.id} className="grid gap-2 border-b border-[#eaeaea] py-5 sm:grid-cols-[8rem_1fr] sm:gap-10">
                  <dt className="text-sm font-semibold tracking-wide">{item.label}</dt>
                  <dd className="whitespace-pre-line text-sm leading-7">{item.value}</dd>
                </div>
              ))}
            </dl>
          ) : null}
          <NewsCta link={post.link} className={facts.length > 0 ? "mt-8" : ""} />
        </FadeUp>
      ) : null}
      {images.length > 0 ? (
        <div className="mx-auto mt-16 max-w-4xl space-y-14">
          {images.map((src) => (
            <FadeUp key={src}>
              <AssetView src={src} alt="" className="block h-auto w-full bg-[#f7f7f7]" />
            </FadeUp>
          ))}
        </div>
      ) : null}
          </>
        }
      >
        <Link href="/news" className={hero ? "text-hit text-hit-on-dark text-[11px] tracking-[0.18em]" : "text-hit text-[11px] tracking-[0.18em]"}>
          {t.pages.backToNews}
        </Link>
        <div className={hero ? "mt-8 flex items-center gap-3 text-[12px] tracking-[0.14em] text-white/75" : "mt-8 flex items-center gap-3 text-[12px] tracking-[0.14em] text-[#8a8a8a]"}>
          <span>{post.date}</span>
          <span className={hero ? "border border-white/50 px-2 py-1 text-white" : "bg-[#f7f7f7] px-2 py-1 text-[#111111]"}>{t.categories[post.category]}</span>
        </div>
        <h1 className="mt-4 max-w-4xl text-4xl font-semibold leading-tight tracking-tight sm:text-6xl">{post.title}</h1>
        {tags.length > 0 ? (
          <p className={hero ? "mt-5 text-sm tracking-wide text-white/70" : "mt-5 text-sm tracking-wide text-[#8a8a8a]"}>{tags.map((tag) => `#${tag}`).join("  ")}</p>
        ) : null}
        {post.summary ? <p className={hero ? "mt-6 max-w-2xl text-sm leading-7 text-white/85" : "mt-6 max-w-2xl text-sm leading-7 text-[#6d6d6d]"}>{post.summary}</p> : null}
      </HeroBackdrop>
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
