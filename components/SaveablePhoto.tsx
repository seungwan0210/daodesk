"use client";

import { useAssetUrl } from "@/components/AssetView";

export function SaveablePhoto({
  src,
  alt,
  filename,
  label,
}: {
  src: string;
  alt: string;
  filename: string;
  label: string;
}) {
  const url = useAssetUrl(src);
  if (!url) return null;
  return (
    <>
      <img src={url} alt={alt} className="detail-photo block h-auto w-full" />
      <a href={url} download={filename} className="btn-secondary mt-3">
        {label}
      </a>
    </>
  );
}

export function photoFileName(title: string, index: number) {
  const safe = title.replace(/[\\/:*?"<>|]+/g, " ").trim() || "photo";
  return `${safe}-${String(index + 1).padStart(2, "0")}.jpg`;
}
