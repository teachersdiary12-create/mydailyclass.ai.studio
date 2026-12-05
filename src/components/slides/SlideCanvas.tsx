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
  const val = opacity ?? 0.82;
  if (val <= 0.05) return "bg-transparent";
  if (val <= 0.2) return "bg-card/15";
  if (val <= 0.35) return "bg-card/30";
  if (val <= 0.55) return "bg-card/50";
  if (val <= 0.68) return "bg-card/65";
  if (val <= 0.76) return "bg-card/75";
  if (val <= 0.83) return "bg-card/80";
  if (val <= 0.88) return "bg-card/85";
  if (val <= 0.93) return "bg-card/90";
  if (val <= 0.98) return "bg-card/95";
  return "bg-card";
}

export function SlideCanvas({
  children,
  fullscreen = false,
  background,
  onOverflowChange,
}: SlideCanvasProps) {
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const [imgFailed, setImgFailed] = useState(false);

  const rawBgSrc = background && background.mode !== "none" && background.src ? background.src : "";
  const normalizedBg = rawBgSrc.includes("background_math.png")
    ? "/allicon/slide_background.png"
    : rawBgSrc;
  const bgSrc = normalizedBg ? getIconImagePath(normalizedBg) : "";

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

  const isSlideFrame = Boolean(bgSrc && bgSrc.includes("slide_background.png"));
  const fitClass =
    background?.fit === "contain"
      ? "object-contain"
      : isSlideFrame
        ? "object-fill"
        : "object-cover";
  const effectiveOpacity =
    isSlideFrame && background?.mode === "auto" ? 0 : background?.overlayOpacity;
  const overlayCls = resolveOverlayClass(effectiveOpacity);

  return (
    <div
      className={`slide-canvas card-play relative flex flex-col justify-between overflow-hidden bg-card shadow-pop ${
        fullscreen
          ? "max-w-[min(96vw,calc((100vh-7.5rem)*16/9))]! border-primary/40"
          : "min-h-[300px] sm:min-h-[380px]"
      }`}
    >
      {bgSrc && !imgFailed && (
        <div className="pointer-events-none absolute inset-0 z-0 select-none" aria-hidden>
          <img
            src={bgSrc}
            alt=""
            onError={() => setImgFailed(true)}
            className={`h-full w-full ${fitClass}`}
          />
          <div className={`absolute inset-0 ${overlayCls}`} />
        </div>
      )}

      <div
        ref={scrollRef}
        className={`relative z-10 flex h-full w-full flex-col justify-between overflow-y-auto ${
          isSlideFrame
            ? "px-5 pt-5 pb-9 sm:px-9 sm:pt-7 sm:pb-12 md:px-12 md:pt-8 md:pb-14"
            : "p-4 sm:p-6 md:p-8"
        }`}
      >
        {children}
      </div>
    </div>
  );
}
