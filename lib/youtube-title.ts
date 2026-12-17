import { normalizeMediaUrl } from "@/lib/embed";

/** 유튜브 oEmbed로 제목을 가져옵니다. API 키가 필요 없습니다. */
export async function fetchYouTubeTitle(pageUrl: string, signal?: AbortSignal) {
  const endpoint = `https://www.youtube.com/oembed?url=${encodeURIComponent(normalizeMediaUrl(pageUrl))}&format=json`;
  const response = await fetch(endpoint, { signal });
  if (!response.ok) throw new Error("missing");
  const data: unknown = await response.json();
  if (!data || typeof data !== "object" || !("title" in data) || typeof data.title !== "string") {
    throw new Error("missing");
  }
  const title = data.title.trim();
  if (!title) throw new Error("missing");
  return title;
}

export function isYouTubeUrl(input: string) {
  try {
    const url = new URL(normalizeMediaUrl(input));
    if (url.protocol !== "https:" && url.protocol !== "http:") return false;
    const host = url.hostname.replace(/^www\./, "");
    return (
      host === "youtu.be" ||
      host === "youtube.com" ||
      host === "m.youtube.com" ||
      host === "music.youtube.com" ||
      host === "youtube-nocookie.com"
    );
  } catch {
    return false;
  }
}

export function youtubeVideoId(input: string) {
  if (!isYouTubeUrl(input)) return "";
  const url = new URL(normalizeMediaUrl(input));
  const host = url.hostname.replace(/^www\./, "");
  if (host === "youtu.be") return url.pathname.split("/").filter(Boolean)[0] ?? "";
  const fromQuery = url.searchParams.get("v");
  if (fromQuery) return fromQuery;
  const matched = url.pathname.match(/\/(?:embed|shorts|live|v|e)\/([\w-]{6,})/);
  return matched?.[1] ?? "";
}

/** 직접 등록이 없을 때 쓸 썸네일. maxres를 먼저 보고, 없으면 oEmbed 또는 hq를 씁니다. */
export async function resolveYouTubeThumb(pageUrl: string, signal?: AbortSignal) {
  const id = youtubeVideoId(pageUrl);
  if (!id) return "";
  const max = `https://i.ytimg.com/vi/${id}/maxresdefault.jpg`;
  const hq = `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
  if (await imageIsLarge(max)) return max;
  if (signal?.aborted) return "";
  try {
    const endpoint = `https://www.youtube.com/oembed?url=${encodeURIComponent(normalizeMediaUrl(pageUrl))}&format=json`;
    const response = await fetch(endpoint, { signal });
    if (response.ok) {
      const data: unknown = await response.json();
      if (data && typeof data === "object" && "thumbnail_url" in data && typeof data.thumbnail_url === "string") {
        const thumb = data.thumbnail_url.trim();
        if (thumb) return thumb;
      }
    }
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") return "";
  }
  return hq;
}

function imageIsLarge(src: string) {
  return new Promise<boolean>((resolve) => {
    const image = new Image();
    image.onload = () => resolve(image.naturalWidth > 120);
    image.onerror = () => resolve(false);
    image.src = src;
  });
}

export function isPlaceholderTitle(title: string) {
  const value = title.trim();
  return value.length === 0 || value === "메인" || /^서브\s*[1-4]$/.test(value);
}
