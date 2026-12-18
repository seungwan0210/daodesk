/** Firebase Storage 객체 이름. 올린 파일은 media/아이디 로 두고, 지우기도 같은 이름을 지웁니다. */
export function remoteObjectName(id: string) {
  return `media/${id}`;
}

/**
 * 관리자가 사진을 지우면 원격 저장소의 같은 파일도 지웁니다.
 * 버킷 주소가 없으면 Firebase가 아직 없는 상태라 이 브라우저 파일만 지웁니다.
 */
export async function deleteRemoteAsset(id: string) {
  if (!process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET || typeof window === "undefined") return;
  const response = await fetch("/api/media", {
    method: "DELETE",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ id }),
  });
  if (!response.ok) throw new Error("remote-media");
}
