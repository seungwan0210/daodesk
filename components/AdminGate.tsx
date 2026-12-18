"use client";

import { FormEvent, useEffect, useState } from "react";
import { AdminBoard } from "@/components/AdminBoard";
import {
  ensureAdminSession,
  getAdminSession,
  signInAdmin,
  signOutAdmin,
  subscribeAdminSession,
  type AdminSession,
} from "@/lib/admin-access";

const pending: AdminSession = { ready: false, configured: false, user: null, admin: false, error: "" };

export function AdminGate() {
  const [session, setSession] = useState<AdminSession>(pending);

  useEffect(() => {
    ensureAdminSession();
    setSession(getAdminSession());
    return subscribeAdminSession(() => setSession(getAdminSession()));
  }, []);

  if (!session.ready) {
    return <p className="py-16 text-center text-sm text-[#8a8a8a]">관리자 권한을 확인하고 있습니다.</p>;
  }
  if (session.admin) return <AdminBoard />;
  if (!session.configured) {
    return (
      <section className="mx-auto max-w-md py-16 text-center">
        <h1 className="text-3xl font-medium tracking-tight">관리자</h1>
        <p className="mt-4 text-sm leading-6 text-[#6e6e73]">Firebase 키가 있어야 관리자 로그인을 할 수 있습니다.</p>
      </section>
    );
  }

  return <AdminLogin session={session} />;
}

function AdminLogin({ session }: { session: AdminSession }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      await signInAdmin(email, password);
    } catch {
      setError("이메일 또는 비밀번호가 올바르지 않습니다.");
    } finally {
      setBusy(false);
    }
  }

  if (session.user) {
    return (
      <section className="mx-auto max-w-md py-16 text-center">
        <h1 className="text-3xl font-medium tracking-tight">관리자</h1>
        <p className="mt-4 text-sm leading-6 text-[#6e6e73]">
          {session.error || `${session.user.email || session.user.uid} 계정은 관리자 목록에 없습니다.`}
        </p>
        <button type="button" className="mt-4 border border-[#111111] px-4 py-2 text-sm" onClick={() => void signOutAdmin()}>
          로그아웃
        </button>
      </section>
    );
  }

  return (
    <section className="mx-auto max-w-md py-16">
      <h1 className="text-center text-3xl font-medium tracking-tight">관리자</h1>
      <p className="mt-4 text-center text-sm leading-6 text-[#6e6e73]">허용된 계정만 이 화면을 엽니다.</p>
      <form className="mt-8 grid gap-4" onSubmit={(event) => void onSubmit(event)}>
        <label className="grid gap-2 text-sm">
          이메일
          <input
            type="email"
            name="email"
            autoComplete="username"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className="border-b border-[#eaeaea] py-2 text-base outline-none focus:border-[#111111]"
            required
          />
        </label>
        <label className="grid gap-2 text-sm">
          비밀번호
          <input
            type="password"
            name="password"
            autoComplete="current-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            className="border-b border-[#eaeaea] py-2 text-base outline-none focus:border-[#111111]"
            required
          />
        </label>
        {error ? <p className="text-sm leading-6">{error}</p> : null}
        <button type="submit" className="mt-2 border border-[#111111] px-4 py-2 text-sm" disabled={busy}>
          {busy ? "확인 중" : "로그인"}
        </button>
      </form>
    </section>
  );
}
