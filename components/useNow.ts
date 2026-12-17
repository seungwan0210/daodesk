"use client";

import { startTransition, useEffect, useState } from "react";

/** 현재 시각은 첫 화면을 그린 뒤에 읽습니다. 그리는 중에 읽으면 Next.js가 페이지를 막습니다. */
export function useNow() {
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    const tick = () => startTransition(() => setNow(Date.now()));
    tick();
    const id = window.setInterval(tick, 30_000);
    return () => window.clearInterval(id);
  }, []);

  return now;
}
