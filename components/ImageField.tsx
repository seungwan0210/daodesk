"use client";

import { useState, type ReactNode } from "react";
import { AssetView } from "@/components/AssetView";
import { inputClass } from "@/components/formStyles";
import { readImageFile } from "@/lib/image-data";
import { deleteAsset, isManagedMedia, putAsset } from "@/lib/media-store";

export function ImageField({
  label,
  value,
  onChange,
  hint,
  clearLabel = "사진 지우기",
}: {
  label: ReactNode;
  value: string;
  onChange: (value: string) => void;
  hint?: string;
  clearLabel?: string;
}) {
  const [error, setError] = useState("");
  const stored = value.startsWith("asset:") || value.startsWith("data:") || isManagedMedia(value);

  async function commit(next: string) {
    if (isManagedMedia(value) && value !== next) await deleteAsset(value);
    onChange(next);
  }

  async function onFile(file: File | undefined) {
    setError("");
    if (!file) return;
    try {
      await commit(await putAsset(await readImageFile(file)));
    } catch {
      setError("사진을 읽지 못했습니다.");
    }
  }

  return (
    <div className="mt-4">
      <label className="block text-sm">
        {label}
        {hint ? <span className="mt-1 block text-xs font-normal leading-5 text-[#8a8a8a]">{hint}</span> : null}
        <input
          value={stored ? "" : value}
          onChange={(event) => commit(event.target.value)}
          placeholder="https:// 이미지 주소"
          className={inputClass}
        />
      </label>
      <input type="file" accept="image/*" onChange={(event) => onFile(event.target.files?.[0])} className="mt-3 block text-xs" />
      {stored ? <p className="mt-2 text-xs text-[#8a8a8a]">올린 사진이 연결되어 있습니다.</p> : null}
      {error ? <p className="mt-2 text-xs">{error}</p> : null}
      {value ? (
        <>
          <AssetView src={value} alt="" className="mt-3 h-44 w-full bg-[#f7f7f7] object-contain" />
          <button type="button" className="mt-2 text-xs tracking-[0.14em] underline" onClick={() => commit("")}>
            {clearLabel}
          </button>
        </>
      ) : null}
    </div>
  );
}
