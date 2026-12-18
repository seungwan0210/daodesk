/** 관리자 쓰기 여부. 로그인 방식과 분리해 두고, 허용 계정이 확인되면 true가 됩니다. */
let adminWriter = false;

export function setCloudWriter(value: boolean) {
  adminWriter = value;
}

export function canWriteAdminCloud() {
  return adminWriter;
}
