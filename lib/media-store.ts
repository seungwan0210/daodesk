import { getDownloadURL, ref, uploadBytes, uploadBytesResumable } from "firebase/storage";
import { noteLocalWrite } from "@/lib/cloud-publish";
import { getFirebase } from "@/lib/firebase";
import { deleteRemoteAsset, remoteObjectName } from "@/lib/remote-media";
import { createId } from "@/lib/runtime";

const DB_NAME = "darts-portal-media";
const STORE = "files";
const DB_VERSION = 2;
const KEY = "main-video";
const VIDEO_URLS = "darts-portal-video-urls";
/** 사진과 영상은 올릴 때마다 새 이름이라 오래 둬도 바꾼 파일이 바로 보입니다. */
export const ASSET_CACHE = "public, max-age=31536000, immutable";

/** 영상 파일은 용량 때문에 주소가 없으면 이 브라우저의 IndexedDB에 둡니다. */

export function videoStoreKey(slotId = "main") {
  return slotId === "main" ? KEY : `sub-video:${slotId}`;
}

export async function saveVideoFile(file: Blob, slotId = "main", onProgress?: (percent: number) => void) {
  const firebase = getFirebase();
  if (!firebase) return saveBlob(videoStoreKey(slotId), file);
  const objectRef = ref(firebase.storage, remoteObjectName(`video-${slotId}-${createId()}`));
  const task = uploadBytesResumable(objectRef, file, { contentType: file.type || "video/mp4", cacheControl: ASSET_CACHE });
  task.on("state_changed", (snapshot) => {
    if (snapshot.totalBytes > 0) onProgress?.(Math.round((snapshot.bytesTransferred / snapshot.totalBytes) * 100));
  });
  await task;
  const url = await getDownloadURL(objectRef);
  const urls = readVideoUrls();
  const previous = urls[slotId] ?? "";
  urls[slotId] = url;
  window.localStorage.setItem(VIDEO_URLS, JSON.stringify(urls));
  noteLocalWrite(VIDEO_URLS);
  if (previous && previous !== url) await removeVideoObject(slotId, previous).catch(() => undefined);
  return url;
}

async function removeVideoObject(slotId: string, url: string) {
  if (url && mediaUseCount(url) > 0) return;
  const path = url ? storagePathFromUrl(url) : "";
  await deleteRemoteAsset(path ? path.replace(/^media\//, "") : `video-${slotId}`);
}

export function loadVideoUrl(slotId = "main") {
  return readVideoUrls()[slotId] ?? "";
}

export async function loadVideoFile(slotId = "main"): Promise<Blob | null> {
  const remote = readVideoUrls()[slotId];
  if (remote) {
    try {
      const response = await fetch(remote);
      if (response.ok) return await response.blob();
    } catch {
      /* 주소를 열 수 없으면 이 브라우저 파일을 봅니다. */
    }
  }
  return loadBlob(videoStoreKey(slotId));
}

export async function clearVideoFile(slotId = "main") {
  const urls = readVideoUrls();
  const url = urls[slotId] ?? "";
  delete urls[slotId];
  window.localStorage.setItem(VIDEO_URLS, JSON.stringify(urls));
  noteLocalWrite(VIDEO_URLS);
  await removeVideoObject(slotId, url);
  return deleteBlob(videoStoreKey(slotId));
}

export function saveBlob(key: string, file: Blob) {
  return withStore("readwrite", (store) => store.put(file, key));
}

export function loadBlob(key: string): Promise<Blob | null> {
  return withStore("readonly", (store) => store.get(key)).then((value) => (value instanceof Blob ? value : null));
}

export function deleteBlob(key: string) {
  return withStore("readwrite", (store) => store.delete(key));
}

export function listBlobKeys(): Promise<string[]> {
  return withStore("readonly", (store) => store.getAllKeys()).then((keys) => keys.map((key) => String(key)));
}

/** 이미지·영상 파일을 올립니다. Storage가 있으면 다운로드 주소를, 없으면 asset:키 를 돌려줍니다. */
export async function putAsset(file: Blob) {
  const id = createId();
  const firebase = getFirebase();
  if (!firebase) {
    await saveBlob(id, file);
    return `asset:${id}`;
  }
  const objectRef = ref(firebase.storage, remoteObjectName(id));
  await uploadBytes(objectRef, file, { contentType: file.type || "application/octet-stream", cacheControl: ASSET_CACHE });
  return getDownloadURL(objectRef);
}

/** 같은 주소를 쓰는 다른 항목이 있으면 Storage 파일은 남깁니다. */
export async function deleteAsset(token: string) {
  if (!isManagedMedia(token)) return;
  if (mediaUseCount(token) > 1) return;
  if (token.startsWith("asset:")) {
    const id = token.slice("asset:".length);
    await deleteRemoteAsset(id);
    await deleteBlob(id);
    return;
  }
  const firebase = getFirebase();
  if (!firebase) return;
  const path = storagePathFromUrl(token);
  if (!path) return;
  await deleteRemoteAsset(path.replace(/^media\//, ""));
}

export function loadAsset(token: string) {
  if (!token.startsWith("asset:")) return Promise.resolve(null);
  return loadBlob(token.slice("asset:".length));
}

export function forgetAssets(refs: Array<string | undefined>) {
  return Promise.all(refs.map((token) => (token ? deleteAsset(token) : Promise.resolve())));
}

export function isManagedMedia(token: string) {
  return token.startsWith("asset:") || token.includes("firebasestorage.googleapis.com") || token.includes(".firebasestorage.app");
}

/** 이 브라우저에 거울로 남아 있는 저장본에서 같은 파일 주소를 몇 항목이 쓰는지 셉니다. */
export function mediaUseCount(token: string) {
  if (typeof window === "undefined" || !token) return 0;
  let count = 0;
  for (let index = 0; index < window.localStorage.length; index += 1) {
    const key = window.localStorage.key(index);
    if (!key?.startsWith("darts-portal-") || key === "darts-portal-locale") continue;
    try {
      count += countOwners(JSON.parse(window.localStorage.getItem(key) ?? "null"), token);
    } catch {
      const raw = window.localStorage.getItem(key) ?? "";
      if (raw.includes(token)) count += 1;
    }
  }
  return count;
}

function countOwners(value: unknown, token: string): number {
  if (typeof value === "string") return value.includes(token) ? 1 : 0;
  if (Array.isArray(value)) return value.reduce<number>((sum, item) => sum + countOwners(item, token), 0);
  if (!value || typeof value !== "object") return 0;
  const record = value as Record<string, unknown>;
  const own = Object.values(record).some((item) => typeof item === "string" && item.includes(token));
  const nested = Object.values(record)
    .filter((item) => item && typeof item === "object")
    .reduce<number>((sum, item) => sum + countOwners(item, token), 0);
  return (own ? 1 : 0) + nested;
}

function storagePathFromUrl(url: string) {
  try {
    const parsed = new URL(url);
    const marker = "/o/";
    const start = parsed.pathname.indexOf(marker);
    if (start < 0) return "";
    return decodeURIComponent(parsed.pathname.slice(start + marker.length));
  } catch {
    return "";
  }
}

function readVideoUrls(): Record<string, string> {
  if (typeof window === "undefined") return {};
  try {
    const parsed: unknown = JSON.parse(window.localStorage.getItem(VIDEO_URLS) ?? "");
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {};
    return Object.fromEntries(Object.entries(parsed).filter((entry) => typeof entry[1] === "string"));
  } catch {
    return {};
  }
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
