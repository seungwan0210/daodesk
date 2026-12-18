"use client";

import { useEffect, useState } from "react";
import { NOTICES_EVENT, resolveNotice } from "@/lib/notices";

export function NoticeCallout({
  tournamentId,
  fallback,
}: {
  tournamentId: string;
  fallback: string;
}) {
  const [notice, setNotice] = useState(fallback);

  useEffect(() => {
    const sync = () => setNotice(resolveNotice(tournamentId, fallback));
    sync();
    window.addEventListener(NOTICES_EVENT, sync);
    return () => window.removeEventListener(NOTICES_EVENT, sync);
  }, [tournamentId, fallback]);

  if (!notice) return null;

  return (
    <p className="rounded-[22px] bg-[#f5f5f7] p-5 text-sm leading-6 text-[#111111]">{notice}</p>
  );
}
