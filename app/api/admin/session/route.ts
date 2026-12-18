import { bearerToken, verifyAdminToken } from "@/lib/admin-server";

/** 관리자 화면을 열기 전에 ID 토큰과 admins/{uid}를 서버에서 확인합니다. */
export async function POST(request: Request) {
  const body: unknown = await request.json().catch(() => null);
  const fromBody = body && typeof body === "object" && "idToken" in body && typeof body.idToken === "string" ? body.idToken : "";
  const idToken = bearerToken(request) || fromBody;
  const result = await verifyAdminToken(idToken);
  if (!result.ok) return Response.json({ admin: false, error: result.error }, { status: result.status });
  return Response.json({ admin: true, uid: result.uid, email: result.email });
}
