import { AlertTriangle, Video } from "lucide-react";
import { IconImage } from "@/components/IconImage";
import type { SlideMediaImage, SlideMediaVideo } from "@/lib/slide-schema";
import { buildSafeYouTubeEmbedUrl } from "@/lib/youtube";

const SIZE_CLASSES: Record<NonNullable<SlideMediaImage["size"]>, string> = {
  sm: "max-h-28",
  md: "max-h-44",
  lg: "max-h-60",
  full: "max-h-72 w-full",
};

export function SlideImageGallery({ images }: { images: SlideMediaImage[] }) {
  if (!images.length) return null;

  const isMulti = images.length > 1;
  const firstPos = images[0]?.position ?? "center";

  return (
    <div
      className={
        isMulti
          ? "grid gap-3 sm:grid-cols-2 lg:grid-cols-3"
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
            className="overflow-hidden rounded-2xl border-2 border-border bg-muted/20 p-2 text-center"
          >
            <IconImage
              imagePath={img.src}
              alt={img.alt || "স্লাইড ছবি"}
              fallbackLabel={img.alt || img.caption || "ছবি"}
              className={`mx-auto rounded-xl ${sizeCls} ${fitCls}`}
            />
            {img.caption && (
              <figcaption className="mt-1.5 text-xs font-semibold text-muted-foreground">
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
  const safeEmbedUrl =
    buildSafeYouTubeEmbedUrl(video.videoId) ||
    (video.embedUrl.startsWith("https://www.youtube-nocookie.com/embed/") ? video.embedUrl : null);

  if (!safeEmbedUrl) {
    return (
      <div className="flex items-center gap-2 rounded-2xl border-2 border-destructive/40 bg-destructive/10 p-4 text-sm font-semibold text-destructive">
        <AlertTriangle className="h-5 w-5 shrink-0" />
        <span>নিরাপত্তার কারণে এই ভিডিও লিংকটি প্রদর্শন করা সম্ভব নয়।</span>
      </div>
    );
  }

  const ratioClass = video.aspectRatio === "4:3" ? "aspect-[4/3]" : "aspect-video";

  return (
    <div className="mx-auto w-full max-w-xl space-y-1.5">
      <div
        className={`overflow-hidden rounded-2xl border-2 border-border bg-black shadow-sm ${ratioClass}`}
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
        <p className="flex items-center justify-center gap-1.5 text-xs font-bold text-muted-foreground">
          <Video className="h-3.5 w-3.5 text-primary" />
          <span>{video.title}</span>
        </p>
      )}
    </div>
  );
}
