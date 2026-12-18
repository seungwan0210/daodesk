import { readServiceAccount, serviceAccessToken } from "@/lib/google-service";

export type AdminCheck =
  | { ok: true; uid: string; email: string }
  | { ok: false; status: number; error: string };

/** ID 토큰을 확인하고 Firestore admins/{uid}에 있는 계정만 통과시킵니다. */
export async function verifyAdminToken(idToken: string): Promise<AdminCheck> {
  const token = idToken.trim();
  if (!token) return { ok: false, status: 401, error: "로그인이 필요합니다." };

  const apiKey = process.env.NEXT_PUBLIC_FIREBASE_API_KEY?.trim() ?? "";
  const account = readServiceAccount();
  if (!apiKey || !account) {
    return { ok: false, status: 503, error: "서버 관리자 키가 없습니다." };
  }

  const identity = await lookupIdToken(apiKey, token);
  if (!identity) return { ok: false, status: 401, error: "로그인이 필요합니다." };

  try {
    const listed = await adminDocActive(account.projectId, account, identity.uid);
    if (!listed) return { ok: false, status: 403, error: "관리자 목록에 없는 계정입니다." };
    return { ok: true, uid: identity.uid, email: identity.email };
  } catch {
    return { ok: false, status: 503, error: "관리자 목록을 확인하지 못했습니다." };
  }
}

export function bearerToken(request: Request) {
  const header = request.headers.get("authorization") ?? "";
  const match = header.match(/^Bearer\s+(.+)$/i);
  return match?.[1]?.trim() ?? "";
}

async function lookupIdToken(apiKey: string, idToken: string) {
  const response = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(apiKey)}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ idToken }),
  });
  if (!response.ok) return null;
  const body = (await response.json()) as { users?: Array<{ localId?: string; email?: string }> };
  const user = body.users?.[0];
  if (!user?.localId) return null;
  return { uid: user.localId, email: user.email ?? "" };
}

async function adminDocActive(
  projectId: string,
  account: NonNullable<ReturnType<typeof readServiceAccount>>,
  uid: string,
) {
  if (!/^[A-Za-z0-9_-]{1,128}$/.test(uid)) return false;
  const access = await serviceAccessToken(account, "https://www.googleapis.com/auth/datastore");
  const path = `projects/${encodeURIComponent(projectId)}/databases/(default)/documents/admins/${encodeURIComponent(uid)}`;
  const response = await fetch(`https://firestore.googleapis.com/v1/${path}`, {
    headers: { authorization: `Bearer ${access}` },
  });
  if (response.status === 404) return false;
  if (!response.ok) throw new Error("admins");
  const body = (await response.json()) as { fields?: { disabled?: { booleanValue?: boolean } } };
  return body.fields?.disabled?.booleanValue !== true;
}
