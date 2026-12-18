"use client";

import { useEffect, useState } from "react";
import { getCloudStatus, importLocalData, subscribeCloudStatus, type CloudStatus } from "@/lib/cloud-sync";

export function CloudRecovery() {
  const [status, setStatus] = useState<CloudStatus>({ configured: false, error: "", pendingKeys: [] });
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const sync = () => setStatus({ ...getCloudStatus() });
    sync();
    return subscribeCloudStatus(sync);
  }, []);

  async function restore() {
    setBusy(true);
    setMessage("");
    try {
      await importLocalData();
      setMessage("이 브라우저에 있던 내용을 Firestore와 Storage로 옮겼습니다.");
    } catch {
      setMessage("가져오지 못했습니다. Firebase 규칙과 키를 확인해 주세요.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="pt-6 text-xs leading-5 text-[#8a8a8a]">
      {status.configured ? (
        <p>대회, 소식, 매장, 엔트리, 커뮤니티, 명단, 스케치는 Firestore에 저장됩니다. 사진과 영상 파일은 Storage에 저장됩니다.</p>
      ) : (
        <p>Firebase 키가 없으면 이 브라우저의 localStorage와 IndexedDB에만 저장됩니다.</p>
      )}
      {status.error ? <p className="mt-2 text-[#111111]">{status.error}</p> : null}
      {status.configured && status.pendingKeys.length > 0 ? (
        <div className="mt-3">
          <p>이 브라우저에만 남아 있는 저장 내용이 있습니다. Firestore로 가져오면 다른 기기에서도 같은 내용을 봅니다.</p>
          <button type="button" className="mt-2 border border-[#111111] px-3 py-2 text-[#111111]" onClick={() => void restore()} disabled={busy}>
            {busy ? "가져오는 중" : "이 브라우저 내용 가져오기"}
          </button>
        </div>
      ) : null}
      {message ? <p className="mt-2 text-[#111111]">{message}</p> : null}
    </div>
  );
}
