import { deleteRemoteAsset } from "@/lib/remote-media";
import { createId } from "@/lib/runtime";

const DB_NAME = "darts-portal-media";
const STORE = "files";
const DB_VERSION = 2;
const KEY = "main-video";

/** 영상 파일은 용량 때문에 localStorage 대신 이 브라우저의 IndexedDB에 둡니다. */

export function videoStoreKey(slotId = "main") {
  return slotId === "main" ? KEY : `sub-video:${slotId}`;
}

export function saveVideoFile(file: Blob, slotId = "main") {
  return saveBlob(videoStoreKey(slotId), file);
}

export function loadVideoFile(slotId = "main"): Promise<Blob | null> {
  return loadBlob(videoStoreKey(slotId));
}

export async function clearVideoFile(slotId = "main") {
  await deleteRemoteAsset(`video-${slotId}`);
  return deleteBlob(videoStoreKey(slotId));
}

/** 이미지·영상 파일을 키로 저장합니다. 화면 데이터에는 asset:키 만 남깁니다. */
export function saveBlob(key: string, file: Blob) {
  return withStore("readwrite", (store) => store.put(file, key));
}

export function loadBlob(key: string): Promise<Blob | null> {
  return withStore("readonly", (store) => store.get(key)).then((value) => {
    return value instanceof Blob ? value : null;
  });
}

export function deleteBlob(key: string) {
  return withStore("readwrite", (store) => store.delete(key));
}

export async function putAsset(file: Blob) {
  const id = createId();
  await saveBlob(id, file);
  return `asset:${id}`;
}

export async function deleteAsset(ref: string) {
  if (!ref.startsWith("asset:")) return;
  const id = ref.slice("asset:".length);
  await deleteRemoteAsset(id);
  await deleteBlob(id);
}

export function loadAsset(ref: string) {
  if (!ref.startsWith("asset:")) return Promise.resolve(null);
  return loadBlob(ref.slice("asset:".length));
}

export function forgetAssets(refs: Array<string | undefined>) {
  return Promise.all(refs.map((ref) => (ref ? deleteAsset(ref) : Promise.resolve())));
}

function withStore<T>(mode: IDBTransactionMode, run: (store: IDBObjectStore) => IDBRequest<T>) {
  return new Promise<T>((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE);
    };
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      const db = request.result;
      const transaction = db.transaction(STORE, mode);
      const result = run(transaction.objectStore(STORE));
      result.onsuccess = () => {
        resolve(result.result);
        db.close();
      };
      result.onerror = () => {
        reject(result.error);
        db.close();
      };
    };
  });
}
