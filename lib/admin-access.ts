import { getAuth, onAuthStateChanged, signInWithEmailAndPassword, signOut, type User } from "firebase/auth";
import { setCloudWriter } from "@/lib/cloud-role";
import { getFirebase } from "@/lib/firebase";

export type AdminSession = {
  ready: boolean;
  configured: boolean;
  user: { uid: string; email: string } | null;
  admin: boolean;
  error: string;
};

const empty: AdminSession = { ready: false, configured: false, user: null, admin: false, error: "" };
let session: AdminSession = empty;
const listeners = new Set<() => void>();
let started = false;

export function getAdminSession() {
  return session;
}

export function subscribeAdminSession(listener: () => void) {
  listeners.add(listener);
  ensureAdminSession();
  return () => {
    listeners.delete(listener);
  };
}

function emit() {
  listeners.forEach((listener) => listener());
}

/** Firebase Auth 상태와 서버의 admins/{uid} 확인으로 관리자 여부를 정합니다. */
export function ensureAdminSession() {
  if (started || typeof window === "undefined") return;
  started = true;
  const firebase = getFirebase();
  if (!firebase) {
    session = { ready: true, configured: false, user: null, admin: false, error: "" };
    setCloudWriter(false);
    emit();
    return;
  }
  session = { ...session, configured: true };
  emit();
  onAuthStateChanged(getAuth(firebase.app), (user) => {
    void resolve(user);
  });
}

export async function signInAdmin(email: string, password: string) {
  const firebase = getFirebase();
  if (!firebase) throw new Error("Firebase 키가 없습니다.");
  await signInWithEmailAndPassword(getAuth(firebase.app), email.trim(), password);
}

export async function signOutAdmin() {
  const firebase = getFirebase();
  if (!firebase) return;
  await signOut(getAuth(firebase.app));
}

async function resolve(user: User | null) {
  if (!user) {
    session = { ready: true, configured: true, user: null, admin: false, error: "" };
    setCloudWriter(false);
    emit();
    return;
  }

  session = {
    ready: false,
    configured: true,
    user: { uid: user.uid, email: user.email ?? "" },
    admin: false,
    error: "",
  };
  setCloudWriter(false);
  emit();

  const checked = await confirmAdmin(user);
  session = {
    ready: true,
    configured: true,
    user: { uid: user.uid, email: user.email ?? "" },
    admin: checked.admin,
    error: checked.error,
  };
  setCloudWriter(checked.admin);
  emit();
}

async function confirmAdmin(user: User) {
  try {
    const idToken = await user.getIdToken();
    const response = await fetch("/api/admin/session", {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${idToken}` },
      body: JSON.stringify({ idToken }),
    });
    const body = (await response.json().catch(() => null)) as { admin?: boolean; error?: string } | null;
    if (response.ok && body?.admin) return { admin: true, error: "" };
    return { admin: false, error: body?.error || "관리자 권한을 확인하지 못했습니다." };
  } catch {
    return { admin: false, error: "관리자 권한을 확인하지 못했습니다." };
  }
}
