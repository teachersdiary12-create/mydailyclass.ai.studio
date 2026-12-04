export type YouTubeParseResult =
  | {
      ok: true;
      videoId: string;
      embedUrl: string;
      watchUrl: string;
    }
  | {
      ok: false;
      error: string;
    };

const YOUTUBE_ID_RE = /^[A-Za-z0-9_-]{11}$/;
const ALLOWED_HOSTS = new Set([
  "youtube.com",
  "www.youtube.com",
  "m.youtube.com",
  "music.youtube.com",
  "youtu.be",
  "www.youtu.be",
  "youtube-nocookie.com",
  "www.youtube-nocookie.com",
]);

function extractSrcFromIframe(rawInput: string): string | null {
  const trimmed = rawInput.trim();
  if (!trimmed.toLowerCase().includes("<iframe")) return null;

  // Strictly refuse scripts or inline event handlers
  if (/<script\b|javascript:|data:|vbscript:|on[a-z]+\s*=/i.test(trimmed)) {
    return "__UNSAFE__";
  }

  const srcMatch = trimmed.match(/\bsrc\s*=\s*(?:"([^"]+)"|'([^']+)')/i);
  return (srcMatch?.[1] ?? srcMatch?.[2] ?? "").trim() || null;
}

export function extractYouTubeVideoId(rawUrlOrEmbed: string): YouTubeParseResult {
  const raw = rawUrlOrEmbed.trim();
  if (!raw) {
    return { ok: false, error: "অনুগ্রহ করে YouTube ভিডিওর URL অথবা Embed Code দিন।" };
  }

  // Check plain 11-char ID directly if pasted
  if (YOUTUBE_ID_RE.test(raw)) {
    return {
      ok: true,
      videoId: raw,
      embedUrl: `https://www.youtube-nocookie.com/embed/${raw}?rel=0`,
      watchUrl: `https://www.youtube.com/watch?v=${raw}`,
    };
  }

  let targetUrl = raw;
  if (raw.includes("<")) {
    const iframeSrc = extractSrcFromIframe(raw);
    if (iframeSrc === "__UNSAFE__") {
      return {
        ok: false,
        error:
          "নিরাপত্তার কারণে Script বা অনিরাপদ HTML গ্রহণ করা হয়নি। শুধু অনুমোদিত YouTube Embed দিন।",
      };
    }
    if (!iframeSrc) {
      return {
        ok: false,
        error: "Embed কোডে বৈধ YouTube `src` পাওয়া যায়নি।",
      };
    }
    targetUrl = iframeSrc;
  }

  let parsed: URL;
  try {
    parsed = new URL(targetUrl);
  } catch {
    return {
      ok: false,
      error: "সঠিক YouTube লিংক বা Embed কোড নয়। উদাহরণ: https://www.youtube.com/watch?v=...",
    };
  }

  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    return { ok: false, error: "শুধুমাত্র নিরাপদ http/https YouTube লিংক গ্রহণযোগ্য।" };
  }

  const host = parsed.hostname.toLowerCase();
  if (!ALLOWED_HOSTS.has(host)) {
    return {
      ok: false,
      error: "অন্য কোনো ওয়েবসাইটের iframe/URL গ্রহণযোগ্য নয়। শুধু YouTube লিংক ব্যবহার করুন।",
    };
  }

  let videoId = "";
  if (host === "youtu.be" || host === "www.youtu.be") {
    videoId = parsed.pathname.split("/").filter(Boolean)[0] ?? "";
  } else {
    const segments = parsed.pathname.split("/").filter(Boolean);
    if (
      segments[0] === "embed" ||
      segments[0] === "shorts" ||
      segments[0] === "live" ||
      segments[0] === "v"
    ) {
      videoId = segments[1] ?? "";
    } else if (parsed.searchParams.has("v")) {
      videoId = parsed.searchParams.get("v") ?? "";
    }
  }

  if (!YOUTUBE_ID_RE.test(videoId)) {
    return { ok: false, error: "লিংক থেকে সঠিক YouTube Video ID পাওয়া যায়নি।" };
  }

  return {
    ok: true,
    videoId,
    embedUrl: `https://www.youtube-nocookie.com/embed/${videoId}?rel=0`,
    watchUrl: `https://www.youtube.com/watch?v=${videoId}`,
  };
}

export function buildSafeYouTubeEmbedUrl(videoId: string): string | null {
  if (!YOUTUBE_ID_RE.test(videoId.trim())) return null;
  return `https://www.youtube-nocookie.com/embed/${videoId.trim()}?rel=0`;
}
