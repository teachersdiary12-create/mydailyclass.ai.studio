import { AlertTriangle, Video } from "lucide-react";
import { IconImage } from "@/components/IconImage";
import type { SlideMediaImage, SlideMediaVideo } from "@/lib/slide-schema";
import { buildSafeYouTubeEmbedUrl } from "@/lib/youtube";

const SIZE_CLASSES: Record<NonNullable<SlideMediaImage["size"]>, string> = {
  sm: "max-h-24",
  md: "max-h-36",
  lg: "max-h-48",
  full: "max-h-56 w-full",
};

export function SlideImageGallery({ images }: { images: SlideMediaImage[] }) {
  if (!images.length) return null;

  const isMulti = images.length > 1;
  const firstPos = images[0]?.position ?? "center";

  return (
    <div
      className={
        isMulti
          ? "grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3"
          : `flex ${
              firstPos === "left"
                ? "justify-start"
                : firstPos === "right"
                  ? "justify-end"
                  : "justify-center"
            }`
      }
    >
      {images.map((img) => {
        const sizeCls = SIZE_CLASSES[img.size ?? "md"];
        const fitCls = img.fit === "cover" ? "object-cover" : "object-contain";
        return (
          <figure
            key={img.id}
            className="overflow-hidden rounded-2xl border-2 border-slate-200/95 bg-white/96 p-2 text-center text-[#0F172A] shadow-sm"
          >
            <IconImage
              imagePath={img.src}
              alt={img.alt || "স্লাইড ছবি"}
              fallbackLabel={img.alt || img.caption || "ছবি"}
              className={`mx-auto rounded-xl ${sizeCls} ${fitCls}`}
            />
            {img.caption && (
              <figcaption className="mt-1 text-[clamp(0.75rem,0.95vw,0.88rem)] font-bold text-[#0F172A]">
                {img.caption}
              </figcaption>
            )}
          </figure>
        );
      })}
    </div>
  );
}

export function SlideVideoEmbed({ video }: { video: SlideMediaVideo }) {
  const ratioClass = video.aspectRatio === "4:3" ? "aspect-[4/3]" : "aspect-video";

  if (video.provider === "direct") {
    const isSafeDirect =
      /^https?:\/\//i.test(video.embedUrl) ||
      video.embedUrl.startsWith("/uploads/") ||
      video.embedUrl.startsWith("/audio/");
    if (!isSafeDirect) {
      return (
        <div className="flex items-center gap-2 rounded-2xl border-2 border-[#DC2626] bg-[#FEE2E2] p-3 text-sm font-bold text-[#0F172A]">
          <AlertTriangle className="h-5 w-5 shrink-0 text-[#B91C1C]" />
          <span>নিরাপত্তার কারণে এই ভিডিও লিংকটি প্রদর্শন করা সম্ভব নয়।</span>
        </div>
      );
    }

    return (
      <div className="mx-auto w-full max-w-lg space-y-1">
        <div
          className={`overflow-hidden rounded-2xl border-2 border-slate-300 bg-black shadow-sm ${ratioClass}`}
        >
          <video
            src={video.embedUrl}
            controls
            playsInline
            preload="metadata"
            className="h-full w-full object-contain"
          >
            আপনার ব্রাউজার ভিডিওটি চালাতে পারছে না।
          </video>
        </div>
        {video.title && (
          <p className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white/96 px-3 py-1 text-[clamp(0.75rem,0.95vw,0.88rem)] font-bold text-[#0F172A]">
            <Video className="h-3.5 w-3.5 text-primary" />
            <span>{video.title}</span>
          </p>
        )}
      </div>
    );
  }

  const safeEmbedUrl =
    buildSafeYouTubeEmbedUrl(video.videoId) ||
    (video.embedUrl.startsWith("https://www.youtube-nocookie.com/embed/") ? video.embedUrl : null);

  if (!safeEmbedUrl) {
    return (
      <div className="flex items-center gap-2 rounded-2xl border-2 border-[#DC2626] bg-[#FEE2E2] p-3 text-sm font-bold text-[#0F172A]">
        <AlertTriangle className="h-5 w-5 shrink-0 text-[#B91C1C]" />
        <span>নিরাপত্তার কারণে এই ভিডিও লিংকটি প্রদর্শন করা সম্ভব নয়।</span>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-lg space-y-1">
      <div
        className={`overflow-hidden rounded-2xl border-2 border-slate-300 bg-white shadow-sm ${ratioClass}`}
      >
        <iframe
          src={safeEmbedUrl}
          title={video.title || "পাঠের সহায়ক ভিডিও"}
          loading="lazy"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
          referrerPolicy="strict-origin-when-cross-origin"
          className="h-full w-full border-0"
        />
      </div>
      {video.title && (
        <p className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white/96 px-3 py-1 text-[clamp(0.75rem,0.95vw,0.88rem)] font-bold text-[#0F172A]">
          <Video className="h-3.5 w-3.5 text-primary" />
          <span>{video.title}</span>
        </p>
      )}
    </div>
  );
}
