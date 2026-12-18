"use client";

import { AssetView } from "@/components/AssetView";
import { Placeholder } from "@/components/Placeholder";

export function PhotoFrame({
  src,
  alt,
  ratio = "aspect-[3/4]",
  fit = "cover",
  focus = "center",
}: {
  src?: string;
  alt: string;
  ratio?: string;
  /** cover는 카드 프레임에 맞추고, contain은 잘리지 않게 전체를 보여 줍니다. */
  fit?: "cover" | "contain";
  /** 인물처럼 위가 중요한 사진은 top. */
  focus?: "center" | "top";
}) {
  return (
    <div className={`media-frame relative ${ratio}`} data-fit={fit} data-focus={focus}>
      {src ? (
        <AssetView
          src={src}
          alt={alt}
          className={`absolute inset-0 h-full w-full ${fit === "contain" ? "object-contain" : "object-cover"} ${focus === "top" ? "object-top" : "object-center"}`}
        />
      ) : (
        <Placeholder label={alt} className="absolute inset-0" />
      )}
    </div>
  );
}
