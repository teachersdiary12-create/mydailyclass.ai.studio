import { useEffect, useRef, type ReactNode } from "react";

export type SlideCanvasProps = {
  children: ReactNode;
  fullscreen?: boolean | undefined;
  onOverflowChange?: ((overflows: boolean) => void) | undefined;
};

export function SlideCanvas({ children, fullscreen = false, onOverflowChange }: SlideCanvasProps) {
  const scrollRef = useRef<HTMLDivElement | null>(null);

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

  return (
    <div
      className={`slide-canvas card-play flex flex-col justify-between bg-card shadow-pop ${
        fullscreen
          ? "max-w-[min(96vw,calc((100vh-7.5rem)*16/9))]! border-primary/40"
          : "min-h-[300px] sm:min-h-[380px]"
      }`}
    >
      <div
        ref={scrollRef}
        className="flex h-full w-full flex-col justify-between overflow-y-auto p-4 sm:p-6 md:p-8"
      >
        {children}
      </div>
    </div>
  );
}
