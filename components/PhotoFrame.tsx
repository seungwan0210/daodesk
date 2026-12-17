"use client";

import { AssetView } from "@/components/AssetView";

export function PhotoFrame({
  src,
  alt,
  ratio = "aspect-[3/4]",
}: {
  src?: string;
  alt: string;
  ratio?: string;
}) {
  if (src) {
    return (
      <div className={`media-frame relative ${ratio}`}>
        <AssetView src={src} alt={alt} className="absolute inset-0 h-full w-full object-contain" />
      </div>
    );
  }

  return (
    <div className={`media-frame flex items-end bg-[#f7f7f7] p-6 ${ratio}`}>
      <p className="text-2xl font-medium leading-tight tracking-tight">{alt}</p>
    </div>
  );
}
