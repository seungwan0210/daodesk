"use client";

import Link from "next/link";
import { useLocale } from "@/components/useLocale";

export default function NotFound() {
  const { t } = useLocale();
  return (
    <div className="py-16">
      <h1 className="text-3xl font-medium tracking-tight">{t.missing.page}</h1>
      <p className="mt-3 text-sm text-[#6d6d6d]">{t.missing.pageText}</p>
      <Link href="/" className="mt-6 inline-block text-sm hover:underline">
        {t.missing.home}
      </Link>
    </div>
  );
}
