"use client";

import { useEffect, useState } from "react";
import { loadAsset } from "@/lib/media-store";

export function useAssetUrl(src?: string) {
  const [url, setUrl] = useState(() => (src && !src.startsWith("asset:") ? src : ""));

  useEffect(() => {
    if (!src) {
      setUrl("");
      return;
    }
    if (!src.startsWith("asset:")) {
      setUrl(src);
      return;
    }

    let cancelled = false;
    let objectUrl = "";
    loadAsset(src)
      .then((blob) => {
        if (cancelled || !blob) return;
        objectUrl = URL.createObjectURL(blob);
        setUrl(objectUrl);
      })
      .catch(() => {
        if (!cancelled) setUrl("");
      });

    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [src]);

  return url;
}

export function AssetView({
  src,
  alt,
  className,
}: {
  src?: string;
  alt: string;
  className?: string;
}) {
  const url = useAssetUrl(src);
  if (!url) return null;
  return <img src={url} alt={alt} className={className} />;
}
