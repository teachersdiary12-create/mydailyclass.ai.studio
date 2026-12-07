import { AnimatePresence, motion, type MotionStyle, type Transition } from "framer-motion";
import { Hand, Volume2 } from "lucide-react";
import type { SlideCanvasElement, SlideShapeVariant } from "@/lib/slide-schema";
import { getIconImagePath } from "@/utils/iconHelpers";

function isDarkColor(hex?: string): boolean {
  if (!hex) return false;
  const clean = hex.trim().replace(/^#/, "");
  const full =
    clean.length === 3
      ? clean
          .split("")
          .map((c) => c + c)
          .join("")
      : clean;
  if (!/^[0-9a-fA-F]{6}$/.test(full)) return false;
  const r = parseInt(full.slice(0, 2), 16) / 255;
  const g = parseInt(full.slice(2, 4), 16) / 255;
  const b = parseInt(full.slice(4, 6), 16) / 255;
  return 0.2126 * r + 0.7152 * g + 0.0722 * b < 0.52;
}

function defaultCardColors(el: SlideCanvasElement): {
  bg: string;
  fg: string;
  border: string;
} {
  const defaultBg =
    el.type === "button"
      ? "#FEF3C7"
      : el.type === "shape"
        ? "#DCFCE7"
        : el.type === "text"
          ? "#EFF6FF"
          : "#FFFFFF";
  const bg = el.bgColor || defaultBg;
  const darkBg = isDarkColor(bg);
  const fg = el.textColor || (darkBg ? "#FFFFFF" : "#0F172A");
  const defaultBorder =
    el.type === "button" ? "#F59E0B" : el.type === "shape" ? "#16A34A" : "#CBD5E1";
  const border = el.borderColor || defaultBorder;
  return { bg, fg, border };
}

function shapeRoundingClass(variant?: SlideShapeVariant): string {
  switch (variant) {
    case "pill":
    case "circle":
      return "rounded-full";
    case "callout":
      return "rounded-3xl border-dashed";
    case "arrow":
      return "rounded-l-xl rounded-r-full";
    case "star":
      return "rounded-[28px]";
    default:
      return "rounded-2xl";
  }
}

function getMotionVariants(el: SlideCanvasElement): {
  initial: Record<string, number>;
  animate: Record<string, number>;
  exit: Record<string, number>;
  transition: Transition;
} {
  const anim = el.animation;
  const animType = anim?.type ?? "fade";
  const duration = anim?.duration ?? 0.42;
  const delay = anim?.delay ?? 0;

  if (animType === "none") {
    return {
      initial: { opacity: 1 },
      animate: { opacity: 1, x: 0, y: 0, scale: 1 },
      exit: { opacity: 0 },
      transition: { duration: 0.15 },
    };
  }

  if (animType === "zoom") {
    return {
      initial: { opacity: 0, scale: 0.5 },
      animate: { opacity: 1, scale: 1 },
      exit: { opacity: 0, scale: 0.7 },
      transition: { duration, delay, ease: "easeOut" },
    };
  }

  if (animType === "bounce") {
    return {
      initial: { opacity: 0, scale: 0.6, y: 24 },
      animate: { opacity: 1, scale: 1, y: 0 },
      exit: { opacity: 0, scale: 0.7 },
      transition: {
        type: "spring",
        stiffness: 360,
        damping: 16,
        delay,
      },
    };
  }

  if (animType === "flyIn") {
    const dir = anim?.direction ?? "bottom";
    const offset =
      dir === "left"
        ? { x: -72, y: 0 }
        : dir === "right"
          ? { x: 72, y: 0 }
          : dir === "top"
            ? { x: 0, y: -56 }
            : { x: 0, y: 56 };
    return {
      initial: { opacity: 0, ...offset },
      animate: { opacity: 1, x: 0, y: 0 },
      exit: { opacity: 0, scale: 0.92 },
      transition: { duration, delay, ease: [0.22, 1, 0.36, 1] },
    };
  }

  return {
    initial: { opacity: 0, y: 8 },
    animate: { opacity: 1, y: 0 },
    exit: { opacity: 0 },
    transition: { duration, delay, ease: "easeOut" },
  };
}

function isElementVisible(
  el: SlideCanvasElement,
  animStep: number,
  revealedIds: Set<string>,
  hiddenIds: Set<string>,
): boolean {
  if (hiddenIds.has(el.id)) return false;
  if (el.initiallyHidden) return revealedIds.has(el.id);
  const order = el.animation?.order ?? 0;
  if (order > 0) return animStep >= order || revealedIds.has(el.id);
  return true;
}

export function SlideAnimatedStage({
  elements,
  animStep,
  revealedIds,
  hiddenIds,
  bounceTicks,
  onTriggerClick,
  onPlayAudio,
}: {
  elements: SlideCanvasElement[];
  animStep: number;
  revealedIds: Set<string>;
  hiddenIds: Set<string>;
  bounceTicks: Record<string, number>;
  onTriggerClick: (el: SlideCanvasElement) => void;
  onPlayAudio: (audioUrl?: string, speechText?: string) => void;
}) {
  return (
    <div className="relative flex h-full min-h-0 w-full flex-col gap-2 overflow-y-auto sm:block sm:overflow-hidden">
      <AnimatePresence>
        {elements.map((el) => {
          const visible = isElementVisible(el, animStep, revealedIds, hiddenIds);
          if (!visible) return null;

          const { bg, fg, border } = defaultCardColors(el);
          const motionSpec = getMotionVariants(el);
          const isTrigger = Boolean(el.trigger && el.trigger.targetElementIds.length > 0);
          const hasAudio = Boolean(el.audioUrl || el.speechText);
          const bounceCount = bounceTicks[el.id] ?? 0;
          const alignCls =
            el.textAlign === "left"
              ? "items-start text-left"
              : el.textAlign === "right"
                ? "items-end text-right"
                : "items-center text-center";

          const resolvedImg = el.imageUrl ? getIconImagePath(el.imageUrl) : "";

          return (
            <motion.div
              key={el.id}
              initial={motionSpec.initial}
              animate={motionSpec.animate}
              exit={motionSpec.exit}
              transition={motionSpec.transition}
              style={
                {
                  "--el-x": `${el.x}%`,
                  "--el-y": `${el.y}%`,
                  "--el-w": `${el.w}%`,
                  "--el-h": `${el.h}%`,
                } as MotionStyle
              }
              className="w-full sm:absolute sm:left-[var(--el-x)] sm:top-[var(--el-y)] sm:h-[var(--el-h)] sm:w-[var(--el-w)]"
            >
              <motion.div
                animate={bounceCount > 0 ? { scale: [1, 1.08, 0.96, 1] } : { scale: 1 }}
                transition={{ duration: 0.42 }}
                onClick={(e) => {
                  if (isTrigger) {
                    e.stopPropagation();
                    onTriggerClick(el);
                    if (hasAudio) {
                      onPlayAudio(el.audioUrl, el.speechText || el.content);
                    }
                  } else if (hasAudio) {
                    e.stopPropagation();
                    onPlayAudio(el.audioUrl, el.speechText || el.content);
                  }
                }}
                role={isTrigger || hasAudio ? "button" : undefined}
                tabIndex={isTrigger || hasAudio ? 0 : undefined}
                onKeyDown={(e) => {
                  if ((isTrigger || hasAudio) && (e.key === "Enter" || e.key === " ")) {
                    e.preventDefault();
                    e.stopPropagation();
                    if (isTrigger) onTriggerClick(el);
                    if (hasAudio) onPlayAudio(el.audioUrl, el.speechText || el.content);
                  }
                }}
                style={{
                  backgroundColor: bg,
                  color: fg,
                  borderColor: border,
                }}
                className={`relative flex h-full w-full flex-col justify-center gap-1 border-2 px-3.5 py-2.5 shadow-sm transition-transform ${shapeRoundingClass(el.shapeVariant)} ${alignCls} ${
                  isTrigger
                    ? "cursor-pointer ring-2 ring-amber-400/50 hover:scale-[1.02] active:scale-[0.98]"
                    : hasAudio
                      ? "cursor-pointer hover:scale-[1.01]"
                      : ""
                }`}
              >
                {el.type === "image" && resolvedImg ? (
                  <div className="flex h-full w-full flex-col items-center justify-center gap-1 overflow-hidden">
                    <img
                      src={resolvedImg}
                      alt={el.content || "স্লাইড ছবি"}
                      className="max-h-[82%] max-w-full rounded-xl object-contain"
                    />
                    {el.content && (
                      <span className="truncate font-display text-[clamp(0.85rem,1.2vw,1.05rem)] font-bold">
                        {el.content}
                      </span>
                    )}
                  </div>
                ) : (
                  <div className="flex max-h-full w-full flex-col items-center justify-center gap-1 overflow-hidden">
                    <div className="flex flex-wrap items-center justify-center gap-2">
                      {el.emoji && (
                        <span className="text-[clamp(1.25rem,2vw,1.8rem)] leading-none">
                          {el.emoji}
                        </span>
                      )}
                      {resolvedImg && (
                        <img
                          src={resolvedImg}
                          alt={el.content || ""}
                          className="h-10 w-10 rounded-lg object-contain sm:h-12 sm:w-12"
                        />
                      )}
                      {el.content && (
                        <p
                          className="font-display leading-snug font-bold"
                          style={{
                            fontSize: el.fontSize
                              ? `clamp(0.95rem, 1.8vw, ${el.fontSize}px)`
                              : "clamp(1rem, 1.65vw, 1.45rem)",
                          }}
                        >
                          {el.content}
                        </p>
                      )}
                    </div>
                  </div>
                )}

                {isTrigger && (
                  <span className="mt-0.5 inline-flex items-center gap-1 rounded-full border border-amber-400 bg-white/90 px-2.5 py-0.5 text-[11px] font-bold text-[#0F172A] shadow-xs">
                    <Hand className="h-3 w-3 text-amber-600" />
                    {el.trigger?.hint || "চাপ দিন"}
                  </span>
                )}

                {!isTrigger && hasAudio && (
                  <span
                    className="absolute top-1.5 right-1.5 inline-flex h-6 w-6 items-center justify-center rounded-full border border-slate-200 bg-white/90 text-[#0F172A] shadow-xs"
                    title="শুনতে চাপ দিন"
                  >
                    <Volume2 className="h-3.5 w-3.5" />
                  </span>
                )}
              </motion.div>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
