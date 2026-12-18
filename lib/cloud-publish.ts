type Listener = (key: string) => void;

const listeners = new Set<Listener>();
let silent = 0;

/** 로컬 저장 직후 Firestore로 넘길 때 호출합니다. 원격 반영 중에는 다시 쓰지 않습니다. */
export function noteLocalWrite(key: string) {
  if (silent > 0 || typeof window === "undefined") return;
  listeners.forEach((listener) => listener(key));
}

export function onLocalWrite(listener: Listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function runSilent(work: () => void) {
  silent += 1;
  try {
    work();
  } finally {
    silent -= 1;
  }
}
