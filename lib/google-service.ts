import { createSign } from "node:crypto";

export type ServiceAccount = {
  projectId: string;
  email: string;
  key: string;
};

/** 서버 전용 서비스 계정. NEXT_PUBLIC_ 키와 섞지 않습니다. */
export function readServiceAccount(): ServiceAccount | null {
  const projectId = (process.env.FIREBASE_PROJECT_ID || process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || "").trim();
  const email = process.env.FIREBASE_CLIENT_EMAIL?.trim() ?? "";
  const key = process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, "\n").trim() ?? "";
  if (!projectId || !email || !key) return null;
  return { projectId, email, key };
}

export async function serviceAccessToken(account: ServiceAccount, scope: string) {
  const now = Math.floor(Date.now() / 1000);
  const header = base64url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const payload = base64url(
    JSON.stringify({
      iss: account.email,
      scope,
      aud: "https://oauth2.googleapis.com/token",
      iat: now,
      exp: now + 3600,
    }),
  );
  const signer = createSign("RSA-SHA256");
  signer.update(`${header}.${payload}`);
  const assertion = `${header}.${payload}.${signer.sign(account.key).toString("base64url")}`;
  const response = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion }),
  });
  const token = (await response.json()) as { access_token?: string };
  if (!response.ok || !token.access_token) throw new Error("token");
  return token.access_token;
}

function base64url(value: string) {
  return Buffer.from(value).toString("base64url");
}
