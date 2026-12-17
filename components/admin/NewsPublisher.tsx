"use client";

import { useEffect, useState, type FormEvent } from "react";
import { inputClass, primaryButtonClass } from "@/components/formStyles";
import {
  NEWS_EVENT,
  addCustomNews,
  deleteCustomNews,
  loadCustomNews,
} from "@/lib/news-store";
import type { NewsCategory, NewsPost } from "@/types";

export function NewsPublisher() {
  const [category, setCategory] = useState<NewsCategory>("소식");
  const [title, setTitle] = useState("");
  const [summary, setSummary] = useState("");
  const [body, setBody] = useState("");
  const [error, setError] = useState("");
  const [posts, setPosts] = useState<NewsPost[]>([]);

  useEffect(() => {
    const sync = () => setPosts(loadCustomNews());
    sync();
    window.addEventListener(NEWS_EVENT, sync);
    return () => window.removeEventListener(NEWS_EVENT, sync);
  }, []);

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const paragraphs = body
      .split(/\n+/)
      .map((line) => line.trim())
      .filter((line) => line.length > 0);
    if (!title.trim() || !summary.trim() || paragraphs.length === 0) {
      setError("제목, 요약, 본문을 모두 입력해 주세요.");
      return;
    }
    addCustomNews({
      category,
      title: title.trim(),
      summary: summary.trim(),
      body: paragraphs,
    });
    setTitle("");
    setSummary("");
    setBody("");
    setError("");
  }

  return (
    <section className="mt-10 rounded-2xl border-2 border-line bg-card p-5">
      <h2 className="text-lg font-black">새 소식 등록</h2>
      <p className="mt-1 text-sm leading-6 text-muted">
        등록하면 소식 목록 맨 위에 바로 나타납니다. 샘플 소식은 데이터 파일에
        있고, 여기서는 직접 등록한 글만 지울 수 있습니다.
      </p>
      <form onSubmit={onSubmit} className="mt-4 space-y-4" noValidate>
        <label className="block text-sm font-semibold">
          구분
          <select
            value={category}
            onChange={(event) => setCategory(event.target.value as NewsCategory)}
            className={inputClass}
          >
            <option value="소식">소식</option>
            <option value="공지">공지</option>
          </select>
        </label>
        <label className="block text-sm font-semibold">
          제목
          <input
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            className={inputClass}
          />
        </label>
        <label className="block text-sm font-semibold">
          요약
          <input
            value={summary}
            onChange={(event) => setSummary(event.target.value)}
            className={inputClass}
          />
        </label>
        <label className="block text-sm font-semibold">
          본문
          <textarea
            value={body}
            onChange={(event) => setBody(event.target.value)}
            rows={5}
            placeholder="문단은 줄을 바꿔 구분합니다."
            className={inputClass}
          />
        </label>
        {error ? <p className="text-sm font-semibold text-red">{error}</p> : null}
        <button type="submit" className={primaryButtonClass}>
          소식 등록
        </button>
      </form>
      {posts.length > 0 ? (
        <ul className="mt-5 space-y-2">
          {posts.map((post) => (
            <li
              key={post.id}
              className="flex items-center justify-between gap-3 rounded-xl border-2 border-line px-3 py-2"
            >
              <span className="text-sm">
                <span className="mr-2 font-bold text-clay">{post.category}</span>
                {post.title}
              </span>
              <button
                type="button"
                className="shrink-0 text-xs font-bold text-red"
                onClick={() => setPosts(deleteCustomNews(post.id))}
              >
                삭제
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}
