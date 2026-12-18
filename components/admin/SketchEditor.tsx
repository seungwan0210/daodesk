"use client";

import { useEffect, useState } from "react";
import { AssetView } from "@/components/AssetView";
import { readImageFile } from "@/lib/image-data";
import { createId } from "@/lib/runtime";
import { deleteAsset, putAsset } from "@/lib/media-store";
import { SKETCH_EVENT, addSketches, deleteSketch, loadSketches, type SketchPhoto } from "@/lib/sketches";

export function SketchEditor({ tournamentId }: { tournamentId: string }) {
  const [photos, setPhotos] = useState<SketchPhoto[]>([]);
  const [progress, setProgress] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    const sync = () => setPhotos(loadSketches(tournamentId));
    sync();
    window.addEventListener(SKETCH_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(SKETCH_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, [tournamentId]);

  async function onFiles(list: FileList | null) {
    const files = [...(list ?? [])].filter((file) => file.type.startsWith("image/"));
    if (files.length === 0) return;
    setError("");
    const added: SketchPhoto[] = [];
    for (let index = 0; index < files.length; index += 1) {
      setProgress(`${index + 1} / ${files.length} 올리는 중`);
      try {
        const storageKey = await putCompressed(files[index]);
        added.push({
          id: createId(),
          tournamentId,
          storageKey,
          src: storageKey,
          createdAt: new Date().toISOString(),
        });
      } catch {
        setError("일부 사진을 읽지 못했습니다.");
      }
    }
    addSketches(added);
    setProgress(added.length > 0 ? `${added.length}장을 올렸습니다. 화면은 바로 반영됩니다.` : "");
  }

  async function remove(photo: SketchPhoto) {
    await deleteAsset(photo.storageKey);
    deleteSketch(photo.id);
  }

  return (
    <div className="mt-8 border-t border-[#eaeaea] pt-6">
      <h3 className="text-sm font-medium">현장 스케치</h3>
      <p className="mt-2 text-xs leading-5 text-[#8a8a8a]">
        권장 가로 1600px, 세로는 자유. 스케치 칸은 4:3이고, 사진은 잘리지 않고 전체가 보입니다. 사진을 지우거나 대회를 삭제하면 저장된 파일도 함께 지웁니다.
      </p>
      <input
        type="file"
        accept="image/*"
        multiple
        className="mt-3 block text-xs"
        onChange={(event) => {
          void onFiles(event.target.files);
          event.target.value = "";
        }}
      />
      {progress ? <p className="mt-2 text-xs">{progress}</p> : null}
      {error ? <p className="mt-2 text-xs">{error}</p> : null}
      <ul className="mt-4 grid grid-cols-2 gap-3">
        {photos.map((photo, index) => (
          <li key={photo.id}>
            <p className="mb-1 text-xs tabular-nums text-[#8a8a8a]">{orderNo(index, photos.length)}</p>
            <AssetView src={photo.src} alt="" className="h-28 w-full bg-[#f7f7f7] object-contain" />
            <button type="button" className="mt-2 text-xs underline" onClick={() => void remove(photo)}>
              이 사진 삭제
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

async function putCompressed(file: File) {
  return putAsset(await readImageFile(file));
}

function orderNo(index: number, total: number) {
  const width = total >= 100 ? 3 : 2;
  return String(index + 1).padStart(width, "0");
}
