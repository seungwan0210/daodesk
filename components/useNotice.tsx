"use client";

import { useEffect, useRef, useState } from "react";

/** 버튼 클릭 직후 잠깐 보이는 짧은 안내입니다. */
export function useNotice() {
  const [text, setText] = useState("");
  const timer = useRef(0);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  function notify(message: string) {
    setText(message);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setText(""), 1600);
  }

  const node = text ? (
    <p role="status" className="toast">
      {text}
    </p>
  ) : null;

  return { notify, node };
}
