"use client";

import { useEffect, useState } from "react";
import { useAssetUrl } from "@/components/AssetView";
import { Placeholder } from "@/components/Placeholder";
import { resolveYouTubeThumb } from "@/lib/youtube-title";

export function useVideoThumb(custom: string, pageUrl: string) {
  const customUrl = useAssetUrl(custom.trim());
  const [autoUrl, setAutoUrl] = useState("");

  useEffect(() => {
    if (custom.trim()) {
      setAutoUrl("");
      return;
    }
    const controller = new AbortController();
    resolveYouTubeThumb(pageUrl, controller.signal)
      .then((url) => {
        if (!controller.signal.aborted) setAutoUrl(url);
      })
      .catch(() => {
        if (!controller.signal.aborted) setAutoUrl("");
      });
    return () => controller.abort();
  }, [custom, pageUrl]);

  if (custom.trim()) return customUrl;
  return autoUrl;
}

export function VideoThumb({
  custom,
  pageUrl,
  alt,
}: {
  custom: string;
  pageUrl: string;
  alt: string;
}) {
  const src = useVideoThumb(custom, pageUrl);
  if (!src) {
    return (
      <div className="aspect-video w-full">
        <Placeholder label={alt} />
      </div>
    );
  }
  return <img src={src} alt={alt} className="aspect-video w-full bg-[#f7f7f7] object-cover" />;
}
