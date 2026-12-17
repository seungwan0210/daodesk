"use client";

import { useCallback, useEffect, useState } from "react";
import { EntryForm } from "@/components/EntryForm";
import { Modal } from "@/components/Modal";
import { PosterFace } from "@/components/PosterFace";
import { useLocale } from "@/components/useLocale";
import { NOTICES_EVENT, resolveNotice } from "@/lib/notices";
import type { Tournament } from "@/types";

export function EntryDialog({
  tournament,
  onClose,
}: {
  tournament: Tournament;
  onClose: () => void;
}) {
  const close = useCallback(() => onClose(), [onClose]);
  const { t } = useLocale();
  const [notice, setNotice] = useState(tournament.notice);

  useEffect(() => {
    const sync = () => setNotice(resolveNotice(tournament.id, tournament.notice));
    sync();
    window.addEventListener(NOTICES_EVENT, sync);
    return () => window.removeEventListener(NOTICES_EVENT, sync);
  }, [tournament]);

  return (
    <Modal titleId="entry-dialog-title" onClose={close}>
      <PosterFace tournament={tournament} />
      <h2 id="entry-dialog-title" className="mt-1 text-2xl font-black">
        {tournament.title}
      </h2>
      <p className="mt-2 text-sm leading-6 text-muted">{tournament.summary}</p>
      <dl className="mt-4 space-y-1 text-sm">
        <div className="flex justify-between gap-3">
          <dt className="text-muted">{t.labels.schedule}</dt>
          <dd className="font-semibold">{tournament.dateLabel}</dd>
        </div>
        <div className="flex justify-between gap-3">
          <dt className="text-muted">{t.labels.place}</dt>
          <dd className="font-semibold">{tournament.place}</dd>
        </div>
        <div className="flex justify-between gap-3">
          <dt className="text-muted">{t.labels.fee}</dt>
          <dd className="font-semibold text-clay">{tournament.fee}</dd>
        </div>
      </dl>
      <p className="mt-4 rounded-xl border border-amber/60 bg-amber/15 px-3 py-2 text-sm leading-6 text-clay">
        {notice}
      </p>
      <div className="mt-5 border-t-2 border-line pt-5">
        <EntryForm key={tournament.id} tournament={tournament} />
      </div>
    </Modal>
  );
}
