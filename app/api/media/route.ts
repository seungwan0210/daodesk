import { bearerToken, verifyAdminToken } from "@/lib/admin-server";
import { readServiceAccount, serviceAccessToken } from "@/lib/google-service";

const objectName = /^[A-Za-z0-9-]{1,80}$/;

/** 관리자가 지운 사진과 같은 Firebase Storage 객체를 지웁니다. 버킷이 없으면 아직 원격 파일이 없습니다. */
export async function DELETE(request: Request) {
  const admin = await verifyAdminToken(bearerToken(request));
  if (!admin.ok) return Response.json({ error: admin.error }, { status: admin.status });

  const body: unknown = await request.json().catch(() => null);
  const id = body && typeof body === "object" && "id" in body ? body.id : "";
  if (typeof id !== "string" || !objectName.test(id)) {
    return Response.json({ error: "파일 이름이 올바르지 않습니다." }, { status: 400 });
  }

  const bucket = process.env.FIREBASE_STORAGE_BUCKET?.trim() || process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET?.trim() || "";
  const account = readServiceAccount();
  if (!bucket || !account) {
    return Response.json({ remote: false });
  }

  try {
    const token = await serviceAccessToken(account, "https://www.googleapis.com/auth/devstorage.read_write");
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
