import { describe, expect, it } from "vitest";
import { buildSafeYouTubeEmbedUrl, extractYouTubeVideoId } from "./youtube";

describe("youtube URL and safe iframe parser", () => {
  it("parses standard watch, short youtu.be, shorts, and embed URLs into youtube-nocookie", () => {
    const cases = [
      "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
      "https://youtu.be/dQw4w9WgXcQ?t=42",
      "https://www.youtube.com/shorts/dQw4w9WgXcQ",
      "https://www.youtube.com/embed/dQw4w9WgXcQ",
      "https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ",
    ];
    for (const input of cases) {
      const res = extractYouTubeVideoId(input);
      expect(res.ok).toBe(true);
      if (res.ok) {
        expect(res.videoId).toBe("dQw4w9WgXcQ");
        expect(res.embedUrl).toBe("https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?rel=0");
      }
    }
  });

  it("extracts video ID from safe YouTube iframe embed snippets", () => {
    const iframe =
      '<iframe width="560" height="315" src="https://www.youtube.com/embed/dQw4w9WgXcQ?si=abc" title="YouTube video player" allowfullscreen></iframe>';
    const res = extractYouTubeVideoId(iframe);
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.videoId).toBe("dQw4w9WgXcQ");
      expect(res.embedUrl).toBe("https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?rel=0");
    }
  });

  it("rejects scripts, javascript URIs, event handlers, and non-YouTube domains", () => {
    expect(extractYouTubeVideoId("<script>alert(1)</script>").ok).toBe(false);
    expect(extractYouTubeVideoId('<iframe src="javascript:alert(1)"></iframe>').ok).toBe(false);
    expect(
      extractYouTubeVideoId(
        '<iframe onload="alert(1)" src="https://www.youtube.com/embed/dQw4w9WgXcQ"></iframe>',
      ).ok,
    ).toBe(false);
    expect(
      extractYouTubeVideoId('<iframe src="https://evil.example.com/embed/dQw4w9WgXcQ"></iframe>')
        .ok,
    ).toBe(false);
    expect(extractYouTubeVideoId("https://vimeo.com/123456").ok).toBe(false);
  });

  it("validates direct video IDs in buildSafeYouTubeEmbedUrl", () => {
    expect(buildSafeYouTubeEmbedUrl("dQw4w9WgXcQ")).toBe(
      "https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?rel=0",
    );
    expect(buildSafeYouTubeEmbedUrl("../evil")).toBeNull();
  });
});
