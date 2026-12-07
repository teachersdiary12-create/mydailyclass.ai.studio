import { useEffect, useRef, useState, type ReactNode } from "react";
import type { SlideBackground } from "@/lib/slide-schema";
import { getIconImagePath } from "@/utils/iconHelpers";

export type SlideCanvasProps = {
  children: ReactNode;
  fullscreen?: boolean | undefined;
  background?: SlideBackground | undefined;
  onOverflowChange?: ((overflows: boolean) => void) | undefined;
};

function resolveOverlayClass(opacity?: number): string {
  const val = opacity ?? 0;
  if (val <= 0.05) return "bg-transparent";
  if (val <= 0.2) return "bg-white/15";
  if (val <= 0.35) return "bg-white/30";
  if (val <= 0.55) return "bg-white/50";
  if (val <= 0.68) return "bg-white/65";
  if (val <= 0.76) return "bg-white/75";
  if (val <= 0.83) return "bg-white/80";
  if (val <= 0.88) return "bg-white/85";
  if (val <= 0.93) return "bg-white/90";
  if (val <= 0.98) return "bg-white/95";
  return "bg-white";
}

export function SlideCanvas({
  children,
  fullscreen = false,
  background,
  onOverflowChange,
}: SlideCanvasProps) {
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const [imgFailed, setImgFailed] = useState(false);

  const rawBgSrc =
    background && background.mode !== "none" && background.src
      ? background.src
      : "/allicon/slide_background.png";
  const normalizedBg = rawBgSrc.includes("background_math.png")
    ? "/allicon/slide_background.png"
    : rawBgSrc;
  const bgSrc = getIconImagePath(normalizedBg || "/allicon/slide_background.png");
  const isCustomBg = Boolean(
    background && background.mode === "image" && bgSrc && !bgSrc.includes("slide_background.png"),
  );

  useEffect(() => {
    setImgFailed(false);
  }, [bgSrc]);

  useEffect(() => {
    if (!onOverflowChange) return;
    const el = scrollRef.current;
    if (!el) return;

    const check = () => {
      onOverflowChange(el.scrollHeight > el.clientHeight + 8);
    };
    check();

    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(check) : null;
    ro?.observe(el);
    return () => ro?.disconnect();
  }, [children, fullscreen, onOverflowChange]);

  const effectiveOpacity = isCustomBg ? (background?.overlayOpacity ?? 0.2) : 0;
  const overlayCls = resolveOverlayClass(effectiveOpacity);

  return (
    <div
      className={`ca-slide-stage rounded-3xl border-2 border-slate-300 shadow-pop max-sm:aspect-auto max-sm:min-h-[420px] ${
        fullscreen ? "max-w-[min(96vw,calc((100vh-7.5rem)*16/9))]! border-primary/50" : ""
      }`}
    >
      {isCustomBg && !imgFailed && (
        <div className="pointer-events-none absolute inset-0 z-0 select-none" aria-hidden>
          <img
            src={bgSrc}
            alt=""
            onError={() => setImgFailed(true)}
            className="h-full w-full object-fill"
          />
          <div className={`absolute inset-0 ${overlayCls}`} />
        </div>
      )}

      <div
        ref={scrollRef}
        className="relative z-10 flex h-full w-full flex-col justify-between overflow-hidden"
      >
        {children}
      </div>
    </div>
  );
}
