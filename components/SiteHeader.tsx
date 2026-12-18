"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AssetView } from "@/components/AssetView";
import { DartMark } from "@/components/DartMark";
import { ExternalIcon } from "@/components/ExternalIcon";
import { useLocale } from "@/components/useLocale";
import { useSiteSettings } from "@/components/useSiteSettings";
import { localeLabels, localeOrder } from "@/data/i18n";
import { publicNavItems } from "@/data/navigation";

export function SiteHeader() {
  const pathname = usePathname();
  const { settings } = useSiteSettings();
  const { locale, setLocale, t } = useLocale();
  const headerRef = useRef<HTMLElement>(null);
  const links = settings.links.filter((item) => item.visible && /^https?:\/\//i.test(item.href));

  useEffect(() => {
    const node = headerRef.current;
    if (!node) return;
    const apply = () => {
      document.documentElement.style.setProperty("--site-header-h", `${node.getBoundingClientRect().height}px`);
    };
    apply();
    const observer = new ResizeObserver(apply);
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const brand = (compact: boolean) => (
    <Link href="/" className="flex min-w-0 items-center gap-3">
      {settings.mark ? (
        <AssetView src={settings.mark} alt="" className={compact ? "h-9 w-9 shrink-0 object-contain" : "h-11 w-11 object-contain"} />
      ) : (
        <DartMark className={compact ? "h-9 w-9 shrink-0" : "h-11 w-11"} />
      )}
      <span className="min-w-0">
        <span className={`block truncate font-medium tracking-tight ${compact ? "text-base" : "text-lg"}`}>{settings.siteName}</span>
        <span className="en-display mt-0.5 block truncate text-[10px] tracking-[0.14em] text-[#8a8a8a]">{settings.tagline}</span>
      </span>
    </Link>
  );

  const tools = (
    <div className="flex shrink-0 flex-col items-end gap-2">
      <div className="en-label flex gap-1 text-[11px] tracking-[0.12em]" role="group" aria-label={t.header.language}>
        {localeOrder.map((code) => (
          <button
            key={code}
            type="button"
            aria-pressed={code === locale}
            onClick={() => setLocale(code)}
            className="text-hit px-1.5 py-1"
          >
            {localeLabels[code]}
          </button>
        ))}
      </div>
      <div className="flex items-center gap-1" aria-label={t.header.external}>
        {links.map((item) => (
          <a
            key={item.id}
            href={item.href}
            target="_blank"
            rel="noreferrer"
            title={item.label}
            aria-label={item.label}
            className="inline-flex h-9 w-9 items-center justify-center text-[#111111] transition hover:opacity-50"
          >
            {item.iconImage ? (
              <AssetView src={item.iconImage} alt="" className="h-7 w-7 object-contain" />
            ) : (
              <ExternalIcon name={item.icon} />
            )}
          </a>
        ))}
      </div>
    </div>
  );

  const menu = (className: string) => (
    <nav className={className} aria-label={t.header.menu}>
      {publicNavItems.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          aria-current={item.isActive(pathname) ? "page" : undefined}
          className="nav-link inline-flex shrink-0 items-center py-2 text-sm tracking-tight text-[#111111]"
        >
          {t.nav[item.key]}
        </Link>
      ))}
    </nav>
  );

  return (
    <header ref={headerRef} className="sticky top-0 z-40 border-b border-[#eaeaea] bg-white pt-[env(safe-area-inset-top)] text-[#111111]">
      <div className="lg:hidden">
        <div className="flex items-center justify-between gap-3 px-4 py-3">
          {brand(true)}
          {tools}
        </div>
        {menu("scroll-strip flex gap-5 overflow-x-auto px-4 pb-2.5")}
      </div>
      <div className="mx-auto hidden min-h-[7.5rem] w-full max-w-7xl items-center gap-8 px-8 lg:grid lg:grid-cols-[auto_minmax(0,1fr)_auto]">
        {brand(false)}
        {menu("flex flex-wrap justify-center gap-x-5")}
        {tools}
      </div>
    </header>
  );
}
