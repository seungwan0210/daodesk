export type EmbedKind = "youtube" | "file" | "soop" | "unknown";

export type EmbedTarget = {
  kind: EmbedKind;
  src: string;
  openUrl: string;
};

/** 유튜브·파일 주소·SOOP 시청 주소를 재생 가능한 주소로 바꿉니다. */
export function normalizeMediaUrl(input: string) {
  const trimmed = input.trim();
  const found = trimmed.match(/https?:\/\/[^\s]+/i);
  let value = (found ? found[0] : trimmed).replace(/[)\].,>'"]+$/g, "");
  if (
    !/^https?:\/\//i.test(value) &&
    /^(?:www\.|m\.)?(?:youtube\.com|youtu\.be|music\.youtube\.com|youtube-nocookie\.com)\//i.test(value)
  ) {
    value = `https://${value}`;
  }
  return value;
}

export function resolveEmbed(input: string): EmbedTarget | null {
  const raw = normalizeMediaUrl(input);
  if (!raw) return null;

  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return null;
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") return null;

  const youtube = toYouTubeEmbed(url);
  if (youtube) return { kind: "youtube", src: youtube, openUrl: raw };

  const soop = toSoopEmbed(url);
  if (soop) return soop;

  if (/\.(mp4|webm|ogg)(\?.*)?$/i.test(url.pathname)) {
    return { kind: "file", src: raw, openUrl: raw };
  }

  return { kind: "unknown", src: "", openUrl: raw };
}

function toYouTubeEmbed(url: URL) {
  const host = url.hostname.replace(/^www\./, "");
  if (host === "youtu.be") {
    const id = url.pathname.split("/").filter(Boolean)[0];
    return id ? embedUrl(id) : null;
  }
  if (host !== "youtube.com" && host !== "m.youtube.com" && host !== "music.youtube.com" && host !== "youtube-nocookie.com") {
    return null;
  }
  if (url.pathname === "/watch") {
    const id = url.searchParams.get("v");
    return id ? embedUrl(id) : null;
  }
  const matched = url.pathname.match(/^\/(?:embed|shorts|live|v|e)\/([\w-]{6,})/);
  return matched ? embedUrl(matched[1]) : null;
}

function embedUrl(id: string) {
  return `https://www.youtube.com/embed/${id}`;
}

function toSoopEmbed(url: URL): EmbedTarget | null {
  const host = url.hostname.replace(/^www\./, "");
  const soopHost =
    host.endsWith("sooplive.co.kr") ||
    host.endsWith("sooplive.com") ||
    host.endsWith("afreecatv.com");
  if (!soopHost) return null;

  const path = url.pathname.replace(/\/+$/, "");
  if (/\/embed$/.test(path)) {
    const openPath = path.replace(/\/embed$/, "") || "/";
    return {
      kind: "soop",
      src: `${url.origin}${path}`,
      openUrl: `${url.origin}${openPath}`,
    };
  }

  const vod = path.match(/^\/player\/(\d+)/);
  if (host.startsWith("vod.") && vod) {
    return {
      kind: "soop",
      src: `https://vod.sooplive.co.kr/player/${vod[1]}/embed`,
      openUrl: url.toString(),
    };
  }

  const live = path.match(/^\/([A-Za-z0-9_]+)(?:\/(\d+))?$/);
  if (live && (host.startsWith("play.") || host.includes("afreecatv"))) {
    const watchPath = live[2] ? `/${live[1]}/${live[2]}` : `/${live[1]}`;
    return {
      kind: "soop",
      src: `https://play.sooplive.co.kr${watchPath}/embed`,
      openUrl: `https://play.sooplive.co.kr${watchPath}`,
    };
  }

  return null;
}
