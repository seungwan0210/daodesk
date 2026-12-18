"use client";

import { useEffect } from "react";
import { ensureAdminSession } from "@/lib/admin-access";
import { startCloudSync } from "@/lib/cloud-sync";

/** 화면이 켜지면 Firestore 구독과 관리자 허용 확인을 시작합니다. 키가 없으면 아무 것도 하지 않습니다. */
export function CloudBridge() {
  useEffect(() => {
    ensureAdminSession();
    return startCloudSync();
  }, []);
  return null;
}
