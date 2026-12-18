import { createSign } from "node:crypto";

const objectName = /^[A-Za-z0-9-]{1,80}$/;

/** 관리자가 지운 사진과 같은 Firebase Storage 객체를 지웁니다. 버킷이 없으면 아직 원격 파일이 없습니다. */
export async function DELETE(request: Request) {
  const body: unknown = await request.json().catch(() => null);
  const id = body && typeof body === "object" && "id" in body ? body.id : "";
  if (typeof id !== "string" || !objectName.test(id)) {
    return Response.json({ error: "파일 이름이 올바르지 않습니다." }, { status: 400 });
  }

  const bucket = process.env.FIREBASE_STORAGE_BUCKET;
  const email = process.env.FIREBASE_CLIENT_EMAIL;
  const key = process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, "\n");
  if (!bucket || !email || !key) {
    return Response.json({ remote: false });
  }

  try {
    const token = await accessToken(email, key);
    const path = encodeURIComponent(`media/${id}`);
    const removed = await fetch(`https://storage.googleapis.com/storage/v1/b/${bucket}/o/${path}`, {
      method: "DELETE",
      headers: { authorization: `Bearer ${token}` },
    });
    if (!removed.ok && removed.status !== 404) {
      return Response.json({ error: "원격 사진을 지우지 못했습니다." }, { status: 502 });
    }
    return Response.json({ remote: true });
  } catch {
    return Response.json({ error: "원격 사진을 지우지 못했습니다." }, { status: 502 });
  }
}

async function accessToken(email: string, key: string) {
  const now = Math.floor(Date.now() / 1000);
  const header = base64url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const payload = base64url(
    JSON.stringify({
      iss: email,
      scope: "https://www.googleapis.com/auth/devstorage.read_write",
      aud: "https://oauth2.googleapis.com/token",
      iat: now,
      exp: now + 3600,
    }),
  );
  const signer = createSign("RSA-SHA256");
  signer.update(`${header}.${payload}`);
  const assertion = `${header}.${payload}.${signer.sign(key).toString("base64url")}`;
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
