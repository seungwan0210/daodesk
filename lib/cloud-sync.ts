import {
  collection,
  doc,
  getDocs,
  onSnapshot,
  setDoc,
  writeBatch,
  type DocumentData,
  type WriteBatch,
} from "firebase/firestore";
import { getDownloadURL, ref, uploadBytes } from "firebase/storage";
import { canWriteAdminCloud } from "@/lib/cloud-role";
import { onLocalWrite, runSilent } from "@/lib/cloud-publish";
import { getFirebase } from "@/lib/firebase";
import { ASSET_CACHE, listBlobKeys, loadBlob, saveVideoFile } from "@/lib/media-store";

type Access = "admin" | "entry" | "community" | "public";

type ObjectSpec = {
  kind: "object";
  key: string;
  event: string;
  collection: string;
  id: string;
  wrap?: "counts" | "urls";
  access: Access;
};

type ListSpec = {
  kind: "list";
  key: string;
  event: string;
  collection: string;
  idField: "id" | "tournamentId";
  access: Access;
};

type Spec = ObjectSpec | ListSpec;

const specs: Spec[] = [
  { kind: "object", key: "darts-portal-site-settings", event: "darts-portal-site-settings", collection: "siteSettings", id: "main", access: "admin" },
  { kind: "object", key: "darts-portal-notices", event: "darts-portal-notices", collection: "notices", id: "main", access: "admin" },
  { kind: "object", key: "darts-portal-community-likes", event: "darts-portal-community", collection: "communityLikes", id: "counts", wrap: "counts", access: "public" },
  { kind: "object", key: "darts-portal-video-urls", event: "darts-portal-site-settings", collection: "mediaIndex", id: "videos", wrap: "urls", access: "admin" },
  { kind: "list", key: "darts-portal-entries", event: "darts-portal-entries", collection: "entries", idField: "id", access: "entry" },
  { kind: "list", key: "darts-portal-news", event: "darts-portal-news", collection: "news", idField: "id", access: "admin" },
  { kind: "list", key: "darts-portal-community", event: "darts-portal-community", collection: "communityPosts", idField: "id", access: "community" },
  { kind: "list", key: "darts-portal-community-comments", event: "darts-portal-community", collection: "communityComments", idField: "id", access: "community" },
  { kind: "list", key: "darts-portal-rosters", event: "darts-portal-rosters", collection: "rosters", idField: "tournamentId", access: "admin" },
  { kind: "list", key: "darts-portal-sketches", event: "darts-portal-sketches", collection: "sketches", idField: "id", access: "admin" },
  { kind: "list", key: "darts-portal-podium", event: "darts-portal-podium", collection: "podium", idField: "id", access: "admin" },
];

export type CloudStatus = {
  configured: boolean;
  error: string;
  pendingKeys: string[];
};

const status: CloudStatus = { configured: false, error: "", pendingKeys: [] };
const emptyCloud = new Set<string>();
const watchers = new Set<() => void>();
let users = 0;
let stop = () => {};

export function getCloudStatus() {
  return status;
}

export function subscribeCloudStatus(listener: () => void) {
  watchers.add(listener);
  return () => {
    watchers.delete(listener);
  };
}

function emit() {
  watchers.forEach((listener) => listener());
}

export function startCloudSync() {
  users += 1;
  if (users === 1) stop = attach();
  return () => {
    users -= 1;
    if (users === 0) {
      stop();
      stop = () => {};
    }
  };
}

function attach() {
  const firebase = getFirebase();
  status.configured = Boolean(firebase);
  status.error = "";
  emit();
  if (!firebase) return () => {};
  const offs = specs.map((spec) => listen(spec));
  const offWrite = onLocalWrite((key) => {
    void pushKey(key);
  });
  return () => {
    offs.forEach((off) => off());
    offWrite();
  };
}

function listen(spec: Spec) {
  const firebase = getFirebase();
  if (!firebase) return () => {};
  if (spec.kind === "object") {
    return onSnapshot(
      doc(firebase.db, spec.collection, spec.id),
      (snap) => {
        if (!snap.exists()) {
          markEmpty(spec.key, true);
          return;
        }
        markEmpty(spec.key, false);
        const data = snap.data();
        const value = spec.wrap === "counts" ? data.counts : spec.wrap === "urls" ? data.urls : data;
        applyLocal(spec, value);
      },
      (error) => fail(error),
    );
  }
  return onSnapshot(
    collection(firebase.db, spec.collection),
    (snap) => {
      if (snap.empty) {
        markEmpty(spec.key, true);
        return;
      }
      markEmpty(spec.key, false);
      const rows = snap.docs.map((item) => {
        const data = item.data();
        const order = typeof data._order === "number" ? data._order : 0;
        const rest = { ...data };
        delete rest._order;
        return { order, item: rest };
      });
      rows.sort((a, b) => a.order - b.order);
      applyLocal(spec, rows.map((row) => row.item));
    },
    (error) => fail(error),
  );
}

function markEmpty(key: string, empty: boolean) {
  if (empty) emptyCloud.add(key);
  else emptyCloud.delete(key);
  status.pendingKeys = specs
    .map((spec) => spec.key)
    .filter((key) => emptyCloud.has(key) && localHasData(key));
  emit();
}

function fail(error: unknown) {
  const code = error && typeof error === "object" && "code" in error ? String(error.code) : "";
  status.error = code === "permission-denied" ? "Firestore 규칙에서 읽기나 쓰기가 막혀 있습니다." : "Firebase와 연결하지 못했습니다.";
  emit();
}

function applyLocal(spec: Spec, value: unknown) {
  const next = JSON.stringify(value ?? (spec.kind === "list" ? [] : {}));
  const current = window.localStorage.getItem(spec.key);
  if (current && stable(current) === stable(next)) return;
  runSilent(() => window.localStorage.setItem(spec.key, next));
  window.dispatchEvent(new Event(spec.event));
}

async function pushKey(key: string) {
  const spec = specs.find((item) => item.key === key);
  const firebase = getFirebase();
  if (!spec || !firebase) return;
  if (spec.access === "admin" && !canWriteAdminCloud()) return;
  const raw = window.localStorage.getItem(key);
  if (!raw) return;
  try {
    if (spec.kind === "object") await pushObject(spec, raw);
    else await pushList(spec, raw);
    status.error = "";
    markEmpty(spec.key, false);
  } catch (error) {
    fail(error);
  }
}

async function pushObject(spec: ObjectSpec, raw: string) {
  const firebase = getFirebase();
  if (!firebase) return;
  const parsed: unknown = JSON.parse(raw);
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return;
  const payload = spec.wrap === "counts" ? { counts: clean(parsed) } : spec.wrap === "urls" ? { urls: clean(parsed) } : clean(parsed);
  await setDoc(doc(firebase.db, spec.collection, spec.id), payload as DocumentData);
}

async function pushList(spec: ListSpec, raw: string) {
  const firebase = getFirebase();
  if (!firebase) return;
  const parsed: unknown = JSON.parse(raw);
  if (!Array.isArray(parsed)) return;
  const items = parsed.filter((item): item is Record<string, unknown> => Boolean(item) && typeof item === "object" && !Array.isArray(item));
  const col = collection(firebase.db, spec.collection);
  const existing = await getDocs(col);
  const existingIds = new Set(existing.docs.map((snap) => snap.id));
  const ids = new Set(items.map((item) => String(item[spec.idField] ?? "")).filter(Boolean));
  const admin = canWriteAdminCloud();
  const ops: Array<(batch: WriteBatch) => void> = [];
  items.forEach((item, index) => {
    const id = String(item[spec.idField] ?? "");
    if (!id) return;
    const exists = existingIds.has(id);
    if (!admin && spec.access === "entry" && exists) return;
    if (!admin && spec.access === "community" && exists) return;
    const order = !admin && !exists ? -Date.now() : index;
    ops.push((batch) => batch.set(doc(col, id), { ...clean(item), _order: order }));
  });
  existing.forEach((snap) => {
    if (ids.has(snap.id)) return;
    if (!admin && spec.access === "entry") return;
    ops.push((batch) => batch.delete(snap.ref));
  });
  let batch = writeBatch(firebase.db);
  let count = 0;
  for (const op of ops) {
    op(batch);
    count += 1;
    if (count === 400) {
      await batch.commit();
      batch = writeBatch(firebase.db);
      count = 0;
    }
  }
  if (count > 0) await batch.commit();
}

export async function importLocalData() {
  const firebase = getFirebase();
  if (!firebase) throw new Error("missing-firebase");
  if (!canWriteAdminCloud()) throw new Error("not-admin");
  for (const spec of specs) {
    const raw = window.localStorage.getItem(spec.key);
    if (!raw || !localHasData(spec.key)) continue;
    const next = await rewriteAssets(raw);
    if (next !== raw) {
      runSilent(() => window.localStorage.setItem(spec.key, next));
      window.dispatchEvent(new Event(spec.event));
    }
    await pushKey(spec.key);
  }
  await importVideoBlobs();
}

async function importVideoBlobs() {
  const keys = await listBlobKeys();
  for (const key of keys) {
    const slotId = key === "main-video" ? "main" : key.startsWith("sub-video:") ? key.slice("sub-video:".length) : "";
    if (!slotId) continue;
    const blob = await loadBlob(key);
    if (blob) await saveVideoFile(blob, slotId);
  }
}

async function rewriteAssets(raw: string) {
  const ids = [...new Set([...raw.matchAll(/asset:([A-Za-z0-9-]{8,})/g)].map((match) => match[1]))];
  let next = raw;
  for (const id of ids) {
    const blob = await loadBlob(id);
    if (!blob) continue;
    const url = await putAssetFromExisting(id, blob);
    if (url) next = next.split(`asset:${id}`).join(url);
  }
  return next;
}

async function putAssetFromExisting(id: string, file: Blob) {
  const firebase = getFirebase();
  if (!firebase) return "";
  const objectRef = ref(firebase.storage, `media/${id}`);
  await uploadBytes(objectRef, file, { contentType: file.type || "application/octet-stream", cacheControl: ASSET_CACHE });
  return getDownloadURL(objectRef);
}

function localHasData(key: string) {
  const raw = window.localStorage.getItem(key);
  return Boolean(raw && raw !== "[]" && raw !== "{}");
}

function stable(raw: string) {
  try {
    return JSON.stringify(sortValue(JSON.parse(raw)));
  } catch {
    return raw;
  }
}

function sortValue(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(sortValue);
  if (!value || typeof value !== "object") return value;
  return Object.fromEntries(
    Object.keys(value as Record<string, unknown>)
      .sort()
      .map((key) => [key, sortValue((value as Record<string, unknown>)[key])]),
  );
}

function clean<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}
