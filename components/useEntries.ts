"use client";

import { useEffect, useState } from "react";
import { ENTRIES_EVENT, loadEntries } from "@/lib/entries";
import type { Entry } from "@/types";

/** 첫 화면에서는 null입니다. 저장된 접수를 읽은 뒤에만 정원 마감을 계산합니다. */
export function useEntries() {
  const [entries, setEntries] = useState<Entry[] | null>(null);

  useEffect(() => {
    const sync = () => setEntries(loadEntries());
    sync();
    window.addEventListener(ENTRIES_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(ENTRIES_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  return entries;
}
