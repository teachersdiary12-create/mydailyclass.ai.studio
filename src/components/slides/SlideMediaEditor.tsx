import { useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Code2,
  ImagePlus,
  Link2,
  RefreshCw,
  Trash2,
  UploadCloud,
  Video,
} from "lucide-react";
import { IconImage } from "@/components/IconImage";
import { IconLibrary } from "@/components/IconLibrary";
import { SlideVideoEmbed } from "@/components/slides/SlideMediaRenderer";
import { supabase } from "@/integrations/supabase/client";
import type { SlideMediaImage, SlideMediaVideo } from "@/lib/slide-schema";
import { extractYouTubeVideoId } from "@/lib/youtube";

type AssetStatus = {
  githubConfigured: boolean;
  owner: string;
  repo: string;
  branch: string;
  missingEnv: string[];
};

const ALLOWED_TYPES = new Set(["image/png", "image/jpeg", "image/jpg", "image/webp"]);
const MAX_BYTES = 4 * 1024 * 1024;

async function getAccessToken(): Promise<string | null> {
  const { data } = await supabase.auth.getSession();
  return data.session?.access_token ?? null;
}

function readBlobAsBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || "");
      const idx = result.indexOf(",");
      resolve(idx >= 0 ? result.slice(idx + 1) : result);
    };
    reader.onerror = () => reject(new Error("ফাইল পড়া যায়নি।"));
    reader.readAsDataURL(blob);
  });
}

async function compressImageIfNeeded(
  file: File,
  enableCompress: boolean,
): Promise<{ blob: Blob; mimeType: string; fileName: string }> {
  const origType = file.type.toLowerCase();
  if (!enableCompress || (file.size <= 900 * 1024 && origType === "image/webp")) {
    return { blob: file, mimeType: origType, fileName: file.name };
  }

  return new Promise((resolve) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(url);
      const maxDim = 1440;
      let { width, height } = img;
      if (width > maxDim || height > maxDim) {
        const scale = maxDim / Math.max(width, height);
        width = Math.round(width * scale);
        height = Math.round(height * scale);
      }
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        resolve({ blob: file, mimeType: origType, fileName: file.name });
        return;
      }
      ctx.drawImage(img, 0, 0, width, height);
      const outMime = origType === "image/png" ? "image/png" : "image/webp";
      canvas.toBlob(
        (b) => {
          if (!b || b.size >= file.size) {
            resolve({ blob: file, mimeType: origType, fileName: file.name });
          } else {
            const ext = outMime === "image/png" ? "png" : "webp";
            const base = file.name.replace(/\.[^.]+$/, "");
            resolve({ blob: b, mimeType: outMime, fileName: `${base}.${ext}` });
          }
        },
        outMime,
        0.86,
      );
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve({ blob: file, mimeType: origType, fileName: file.name });
    };
    img.src = url;
  });
}

type ImageUploadManagerProps = {
  images: SlideMediaImage[];
  onChange: (next: SlideMediaImage[]) => void;
  classNumber: number;
  lessonSlug: string;
  slideNumber: number;
  chapterKey: string;
  periodIndex: number;
};

export function ImageUploadManager({
  images,
  onChange,
  classNumber,
  lessonSlug,
  slideNumber,
  chapterKey,
  periodIndex,
}: ImageUploadManagerProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [status, setStatus] = useState<AssetStatus | null>(null);
  const [compressEnabled, setCompressEnabled] = useState(true);
  const [dragActive, setDragActive] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [replaceId, setReplaceId] = useState<string | null>(null);
  const [showIconPicker, setShowIconPicker] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const token = await getAccessToken();
        if (!token) return;
        const res = await fetch("/api/slides/asset-status", {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!res.ok) return;
        const json = (await res.json()) as AssetStatus & { ok?: boolean };
        if (active && json.ok) setStatus(json);
      } catch {
        // ignore status check error
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const handleFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const file = fileList[0]!;
    setFeedback(null);

    const lowerName = file.name.toLowerCase();
    const mime = file.type.toLowerCase();

    if (mime === "image/svg+xml" || lowerName.endsWith(".svg")) {
      setFeedback({
        ok: false,
        text: "নিরাপত্তার কারণে SVG ফাইল আপলোড অনুমোদিত নয়। অনুগ্রহ করে PNG, JPG অথবা WebP ছবি দিন।",
      });
      return;
    }

    if (!ALLOWED_TYPES.has(mime)) {
      setFeedback({
        ok: false,
        text: "অসমর্থিত ফাইল ফরম্যাট। শুধুমাত্র PNG, JPG, JPEG অথবা WebP ছবি আপলোড করা যাবে।",
      });
      return;
    }

    setUploading(true);
    setProgress(20);

    try {
      const processed = await compressImageIfNeeded(file, compressEnabled);
      setProgress(45);

      if (processed.blob.size > MAX_BYTES) {
        setFeedback({
          ok: false,
          text: `ছবির আকার ${(processed.blob.size / (1024 * 1024)).toFixed(2)} MB — সর্বোচ্চ ৪ MB অনুমোদিত।`,
        });
        setUploading(false);
        setProgress(0);
        return;
      }

      const token = await getAccessToken();
      if (!token) {
        setFeedback({
          ok: false,
          text: "ছবি আপলোডের জন্য অনুমোদিত এডমিন/শিক্ষক সেশন পাওয়া যায়নি।",
        });
        setUploading(false);
        setProgress(0);
        return;
      }

      const dataBase64 = await readBlobAsBase64(processed.blob);
      setProgress(70);

      const res = await fetch("/api/slides/upload-image", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          classNumber,
          lessonSlug,
          slideNumber,
          fileName: processed.fileName,
          mimeType: processed.mimeType,
          dataBase64,
        }),
      });

      const out = (await res.json()) as {
        ok?: boolean;
        src?: string;
        sha?: string;
        error?: string;
      };

      if (!res.ok || !out.ok || !out.src) {
        setFeedback({
          ok: false,
          text: out.error || "ছবি আপলোড সফল হয়নি।",
        });
        setUploading(false);
        setProgress(0);
        return;
      }

      setProgress(100);
      const baseAlt = file.name.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ") || "পাঠের ছবি";

      if (replaceId) {
        const oldImg = images.find((x) => x.id === replaceId);
        const nextList = images.map((x) =>
          x.id === replaceId
            ? {
                ...x,
                src: out.src!,
                sha: out.sha,
              }
            : x,
        );
        onChange(nextList);
        if (oldImg?.src.startsWith("/uploads/lessons/")) {
          void fetch("/api/slides/delete-image", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({ src: oldImg.src, chapterKey, periodIndex }),
          }).catch(() => {});
        }
        setReplaceId(null);
      } else {
        const newImg: SlideMediaImage = {
          id: `img_${Date.now().toString(36)}`,
          src: out.src,
          alt: baseAlt,
          position: "center",
          fit: "contain",
          size: "md",
          sha: out.sha,
        };
        onChange([...images, newImg]);
      }

      setFeedback({
        ok: true,
        text: `ছবি সফলভাবে GitHub রিপোজিটরিতে সংরক্ষিত হয়েছে: ${out.src}`,
      });
    } catch {
      setFeedback({
        ok: false,
        text: "ছবি আপলোডের সময় নেটওয়ার্ক সমস্যা হয়েছে।",
      });
    } finally {
      setUploading(false);
      setTimeout(() => setProgress(0), 600);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const removeImage = async (img: SlideMediaImage) => {
    const nextList = images.filter((x) => x.id !== img.id);
    onChange(nextList);

    if (img.src.startsWith("/uploads/lessons/")) {
      try {
        const token = await getAccessToken();
        if (token) {
          const res = await fetch("/api/slides/delete-image", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({ src: img.src, chapterKey, periodIndex }),
          });
          const out = (await res.json()) as { message?: string };
          if (out.message) {
            setFeedback({ ok: true, text: out.message });
          }
        }
      } catch {
        // local reference removed safely
      }
    } else {
      setFeedback({ ok: true, text: "স্লাইড থেকে ছবির রেফারেন্স সরানো হয়েছে।" });
    }
  };

  const updateImageMeta = (id: string, patch: Partial<SlideMediaImage>) => {
    onChange(images.map((img) => (img.id === id ? { ...img, ...patch } : img)));
  };

  return (
    <div className="space-y-4">
      {/* Backend GitHub connection status */}
      {status && (
        <div
          className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs font-semibold ${
            status.githubConfigured
              ? "border-primary/30 bg-primary/10 text-foreground"
              : "border-destructive/40 bg-destructive/10 text-destructive"
          }`}
        >
          <span>
            {status.githubConfigured
              ? `✅ GitHub Storage সংযুক্ত: ${status.owner}/${status.repo} (${status.branch})`
              : `⚠️ সার্ভারে GITHUB_TOKEN সেট করা নেই (${status.owner}/${status.repo}) — ছবি আপলোডের আগে Server Secret-এ GITHUB_TOKEN যোগ করুন।`}
          </span>
          <span className="font-mono text-[11px] opacity-80">PNG / JPG / WebP · Max 4MB</span>
        </div>
      )}

      {/* Drag & Drop Upload Box */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragActive(true);
        }}
        onDragLeave={() => setDragActive(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragActive(false);
          void handleFiles(e.dataTransfer.files);
        }}
        className={`rounded-2xl border-2 border-dashed p-5 text-center transition ${
          dragActive ? "border-primary bg-primary/10" : "border-border bg-muted/20"
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          className="hidden"
          onChange={(e) => void handleFiles(e.target.files)}
        />
        <UploadCloud className="mx-auto mb-2 h-8 w-8 text-primary" />
        <p className="text-sm font-bold">
          কম্পিউটার থেকে ছবি এখানে টেনে এনে ছাড়ুন অথবা নিচের বোতামে চাপ দিন
        </p>
        <p className="mt-1 text-xs text-muted-foreground">
          সমর্থিত ফরম্যাট: PNG, JPG, JPEG, WebP (সর্বোচ্চ ৪ MB · SVG নিরাপত্তার কারণে বন্ধ)
        </p>

        <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
          <button
            type="button"
            disabled={uploading}
            onClick={() => {
              setReplaceId(null);
              fileInputRef.current?.click();
            }}
            className="inline-flex items-center gap-1.5 rounded-full bg-primary px-4 py-2 text-xs font-bold text-primary-foreground shadow-pop-primary disabled:opacity-50"
          >
            <ImagePlus className="h-4 w-4" />
            {uploading ? "আপলোড হচ্ছে…" : "ছবি নির্বাচন ও আপলোড"}
          </button>
          <button
            type="button"
            onClick={() => setShowIconPicker((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-full bg-accent px-4 py-2 text-xs font-bold text-accent-foreground shadow-pop"
          >
            🎨 {showIconPicker ? "আইকন লাইব্রেরি বন্ধ করুন" : "আইকন লাইব্রেরি থেকে বাছাই করুন"}
          </button>
        </div>

        <label className="mt-3 inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-muted-foreground">
          <input
            type="checkbox"
            checked={compressEnabled}
            onChange={(e) => setCompressEnabled(e.target.checked)}
            className="h-3.5 w-3.5 accent-primary"
          />
          <span>বড় ছবি স্বয়ংক্রিয়ভাবে অপ্টিমাইজ/কমপ্রেস করে দ্রুত আপলোড করুন</span>
        </label>

        {uploading && progress > 0 && (
          <div className="mx-auto mt-3 h-2 max-w-xs overflow-hidden rounded-full bg-muted">
            <div
              className="h-full rounded-full bg-primary transition-all"
              style={{ width: `${progress}%` }}
            />
          </div>
        )}
      </div>

      {feedback && (
        <div
          className={`flex items-start gap-2 rounded-xl p-3 text-xs font-semibold ${
            feedback.ok ? "bg-primary/10 text-foreground" : "bg-destructive/10 text-destructive"
          }`}
        >
          {feedback.ok ? (
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
          ) : (
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {showIconPicker && (
        <div className="rounded-2xl border-2 border-primary/30 bg-background p-3">
          <IconLibrary
            compact
            onSelectIcon={(icon) => {
              onChange([
                ...images,
                {
                  id: `icon_${Date.now().toString(36)}`,
                  src: icon.imagePath,
                  alt: icon.nameBn || icon.nameEn,
                  caption: icon.nameBn || undefined,
                  position: "center",
                  fit: "contain",
                  size: "md",
                },
              ]);
              setShowIconPicker(false);
              setFeedback({
                ok: true,
                text: `আইকন লাইব্রেরি থেকে “${icon.nameBn || icon.nameEn}” স্লাইডে যুক্ত হয়েছে।`,
              });
            }}
          />
        </div>
      )}

      {/* Existing Slide Images List */}
      {images.length > 0 && (
        <div className="space-y-3">
          <p className="text-xs font-extrabold text-primary">স্লাইডে যুক্ত ছবি ({images.length}টি)</p>
          <div className="grid gap-3 md:grid-cols-2">
            {images.map((img) => (
              <div
                key={img.id}
                className="space-y-2 rounded-2xl border-2 border-border bg-card p-3"
              >
                <div className="flex items-start gap-3">
                  <div className="h-20 w-24 shrink-0 overflow-hidden rounded-xl border border-border bg-muted/30 p-1">
                    <IconImage
                      imagePath={img.src}
                      alt={img.alt}
                      fallbackLabel={img.alt || "ছবি"}
                      className="h-full w-full object-contain"
                    />
                  </div>
                  <div className="min-w-0 flex-1 space-y-1">
                    <p className="truncate font-mono text-[11px] text-muted-foreground">
                      {img.src}
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setReplaceId(img.id);
                          fileInputRef.current?.click();
                        }}
                        className="inline-flex items-center gap-1 rounded-full bg-muted px-2.5 py-1 text-[11px] font-bold"
                      >
                        <RefreshCw className="h-3 w-3" /> পরিবর্তন
                      </button>
                      <button
                        type="button"
                        onClick={() => void removeImage(img)}
                        className="inline-flex items-center gap-1 rounded-full bg-destructive/15 px-2.5 py-1 text-[11px] font-bold text-destructive"
                      >
                        <Trash2 className="h-3 w-3" /> সরান
                      </button>
                    </div>
                  </div>
                </div>

                <div className="grid gap-2 sm:grid-cols-2">
                  <label className="space-y-0.5 text-[11px] font-bold">
                    <span>বিকল্প লেখা (Alt)</span>
                    <input
                      className="w-full rounded-lg border border-border bg-background px-2 py-1 text-xs"
                      value={img.alt}
                      onChange={(e) => updateImageMeta(img.id, { alt: e.target.value })}
                    />
                  </label>
                  <label className="space-y-0.5 text-[11px] font-bold">
                    <span>ক্যাপশন (ঐচ্ছিক)</span>
                    <input
                      className="w-full rounded-lg border border-border bg-background px-2 py-1 text-xs"
                      value={img.caption ?? ""}
                      onChange={(e) =>
                        updateImageMeta(img.id, { caption: e.target.value || undefined })
                      }
                    />
                  </label>
                  <label className="space-y-0.5 text-[11px] font-bold">
                    <span>অবস্থান</span>
                    <select
                      className="w-full rounded-lg border border-border bg-background px-2 py-1 text-xs"
                      value={img.position ?? "center"}
                      onChange={(e) =>
                        updateImageMeta(img.id, {
                          position: e.target.value as SlideMediaImage["position"],
                        })
                      }
                    >
                      <option value="center">মাঝখানে</option>
                      <option value="left">বামে</option>
                      <option value="right">ডানে</option>
                      <option value="top">উপরে</option>
                      <option value="grid">গ্রিড</option>
                    </select>
                  </label>
                  <label className="space-y-0.5 text-[11px] font-bold">
                    <span>আকার</span>
                    <select
                      className="w-full rounded-lg border border-border bg-background px-2 py-1 text-xs"
                      value={img.size ?? "md"}
                      onChange={(e) =>
                        updateImageMeta(img.id, { size: e.target.value as SlideMediaImage["size"] })
                      }
                    >
                      <option value="sm">ছোট</option>
                      <option value="md">মাঝারি</option>
                      <option value="lg">বড়</option>
                      <option value="full">পূর্ণ</option>
                    </select>
                  </label>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

type YouTubeEmbedEditorProps = {
  video: SlideMediaVideo | null | undefined;
  onChange: (next: SlideMediaVideo | null) => void;
};

export function YouTubeEmbedEditor({ video, onChange }: YouTubeEmbedEditorProps) {
  const [inputMode, setInputMode] = useState<"url" | "iframe">("url");
  const [rawInput, setRawInput] = useState(
    video ? `https://www.youtube.com/watch?v=${video.videoId}` : "",
  );
  const [videoTitle, setVideoTitle] = useState(video?.title ?? "");
  const [aspectRatio, setAspectRatio] = useState<"16:9" | "4:3">(video?.aspectRatio ?? "16:9");
  const [position, setPosition] = useState<"center" | "right" | "below">(
    video?.position ?? "center",
  );
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setRawInput(video ? `https://www.youtube.com/watch?v=${video.videoId}` : "");
    setVideoTitle(video?.title ?? "");
    setAspectRatio(video?.aspectRatio ?? "16:9");
    setPosition(video?.position ?? "center");
    setError(null);
  }, [video]);

  const applyVideo = () => {
    const parsed = extractYouTubeVideoId(rawInput);
    if (!parsed.ok) {
      setError(parsed.error);
      return;
    }
    setError(null);
    onChange({
      provider: "youtube",
      videoId: parsed.videoId,
      embedUrl: parsed.embedUrl,
      title: videoTitle.trim() || "পাঠের সহায়ক ভিডিও",
      aspectRatio,
      position,
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setInputMode("url")}
          className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold ${
            inputMode === "url"
              ? "bg-primary text-primary-foreground"
              : "bg-muted text-muted-foreground"
          }`}
        >
          <Link2 className="h-3.5 w-3.5" /> YouTube URL দিন
        </button>
        <button
          type="button"
          onClick={() => setInputMode("iframe")}
          className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold ${
            inputMode === "iframe"
              ? "bg-primary text-primary-foreground"
              : "bg-muted text-muted-foreground"
          }`}
        >
          <Code2 className="h-3.5 w-3.5" /> Embed কোড (&lt;iframe&gt;) দিন
        </button>
      </div>

      <div className="space-y-3 rounded-2xl border-2 border-border bg-muted/20 p-4">
        {inputMode === "url" ? (
          <label className="block space-y-1 text-xs font-bold">
            <span>YouTube ভিডিও লিংক (watch?v= / youtu.be / shorts / embed)</span>
            <input
              className="w-full rounded-xl border-2 border-border bg-background px-3 py-2 text-sm"
              placeholder="https://www.youtube.com/watch?v=... বা https://youtu.be/..."
              value={rawInput}
              onChange={(e) => setRawInput(e.target.value)}
            />
          </label>
        ) : (
          <label className="block space-y-1 text-xs font-bold">
            <span>
              YouTube Embed &lt;iframe&gt; কোড পেস্ট করুন (নিরাপদভাবে শুধু Video ID নেওয়া হবে)
            </span>
            <textarea
              rows={3}
              className="w-full rounded-xl border-2 border-border bg-background p-2.5 font-mono text-xs"
              placeholder='<iframe src="https://www.youtube.com/embed/..." ...></iframe>'
              value={rawInput}
              onChange={(e) => setRawInput(e.target.value)}
            />
          </label>
        )}

        <div className="grid gap-3 sm:grid-cols-3">
          <label className="space-y-1 text-xs font-bold">
            <span>ভিডিও শিরোনাম (ঐচ্ছিক)</span>
            <input
              className="w-full rounded-xl border-2 border-border bg-background px-3 py-2 text-xs"
              placeholder="পাঠের সহায়ক ভিডিও"
              value={videoTitle}
              onChange={(e) => setVideoTitle(e.target.value)}
            />
          </label>
          <label className="space-y-1 text-xs font-bold">
            <span>অনুপাত (Aspect Ratio)</span>
            <select
              className="w-full rounded-xl border-2 border-border bg-background px-3 py-2 text-xs"
              value={aspectRatio}
              onChange={(e) => setAspectRatio(e.target.value as "16:9" | "4:3")}
            >
              <option value="16:9">১৬:৯ ওয়াইডস্ক্রিন</option>
              <option value="4:3">৪:৩ স্ট্যান্ডার্ড</option>
            </select>
          </label>
          <label className="space-y-1 text-xs font-bold">
            <span>স্লাইডে অবস্থান</span>
            <select
              className="w-full rounded-xl border-2 border-border bg-background px-3 py-2 text-xs"
              value={position}
              onChange={(e) => setPosition(e.target.value as "center" | "right" | "below")}
            >
              <option value="center">মাঝখানে</option>
              <option value="right">ডান পাশে (পাঠের সাথে)</option>
              <option value="below">নিচে</option>
            </select>
          </label>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={applyVideo}
            className="inline-flex items-center gap-1.5 rounded-full bg-primary px-4 py-2 text-xs font-bold text-primary-foreground shadow-pop-primary"
          >
            <Video className="h-4 w-4" /> ভিডিও যুক্ত / আপডেট করুন
          </button>
          {video && (
            <button
              type="button"
              onClick={() => {
                setRawInput("");
                setVideoTitle("");
                setError(null);
                onChange(null);
              }}
              className="inline-flex items-center gap-1.5 rounded-full bg-destructive/15 px-4 py-2 text-xs font-bold text-destructive"
            >
              <Trash2 className="h-3.5 w-3.5" /> ভিডিও সরান
            </button>
          )}
        </div>

        {error && (
          <div className="flex items-center gap-2 rounded-xl bg-destructive/10 p-3 text-xs font-semibold text-destructive">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}
      </div>

      {video && (
        <div className="space-y-2 rounded-2xl border-2 border-primary/30 bg-card p-3">
          <p className="text-xs font-extrabold text-primary">
            নিরাপদ YouTube প্রিভিউ ({video.videoId})
          </p>
          <SlideVideoEmbed video={video} />
        </div>
      )}
    </div>
  );
}
