import { deleteObject, ref } from "firebase/storage";
import { getFirebase } from "@/lib/firebase";

/** Firebase Storage 객체 이름. 올린 파일은 media/아이디 로 두고, 지우기도 같은 이름을 지웁니다. */
export function remoteObjectName(id: string) {
  return `media/${id}`;
}

/** 관리자가 사진을 지우면 Storage의 같은 파일도 지웁니다. 없는 파일은 이미 지워진 것으로 봅니다. */
export async function deleteRemoteAsset(id: string) {
  const firebase = getFirebase();
  if (!firebase) return;
  try {
    await deleteObject(ref(firebase.storage, remoteObjectName(id)));
  } catch (error) {
    const code = error && typeof error === "object" && "code" in error ? String(error.code) : "";
    if (code === "storage/object-not-found") return;
    throw error;
  }
}
