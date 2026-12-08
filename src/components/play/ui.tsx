import { Volume2, Star } from "lucide-react";
import type { ReactNode } from "react";
import { speak } from "@/lib/speech";
import { cn } from "@/lib/utils";

export function Speak({
  text,
  className,
  size = "md",
}: {
  text: string;
  className?: string;
  size?: "sm" | "md";
}) {
  return (
    <button
      type="button"
      aria-label="শুনি"
      onClick={(e) => {
        e.stopPropagation();
        speak(text);
      }}
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-full bg-sky text-sky-foreground shadow-pop transition active:translate-y-1",
        size === "sm" ? "h-9 w-9" : "h-12 w-12",
        className,
      )}
    >
      <Volume2 className={size === "sm" ? "h-4 w-4" : "h-6 w-6"} />
    </button>
  );
}

export function PlayButton({
  children,
  onClick,
  disabled,
  variant = "primary",
  className,
}: {
  children: ReactNode;
  onClick?: () => void;
  disabled?: boolean;
  variant?: "primary" | "secondary" | "accent" | "ghost";
  className?: string;
}) {
  const v = {
    primary: "bg-primary text-primary-foreground shadow-pop-primary",
    secondary: "bg-secondary text-secondary-foreground shadow-pop",
    accent: "bg-accent text-accent-foreground shadow-pop",
    ghost: "bg-card text-foreground border-3 border-border shadow-pop",
  }[variant];
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={cn(
        "rounded-2xl px-6 py-3 font-display text-xl font-bold transition active:translate-y-1 disabled:opacity-40 disabled:active:translate-y-0",
        v,
        className,
      )}
    >
      {children}
    </button>
  );
}

export function Stars({ n, size = 20 }: { n: number; size?: number }) {
  return (
    <span className="inline-flex gap-0.5">
      {[0, 1, 2].map((i) => (
        <Star
          key={i}
          style={{ width: size, height: size }}
          className={i < n ? "fill-accent text-warning" : "text-border"}
        />
      ))}
    </span>
  );
}

export function Guide({ text }: { text: string }) {
  return (
    <div className="flex items-start gap-3">
      <div className="animate-bob text-5xl" aria-hidden>
        🦉
      </div>
      <div className="card-play relative flex flex-1 items-center gap-3 p-4">
        <p className="flex-1 text-lg leading-relaxed">{text}</p>
        <Speak text={text} />
      </div>
    </div>
  );
}

export function Counter({ value, max, label }: { value: number; max: number; label?: string }) {
  return (
    <div className="flex items-center gap-3">
      <div className="h-4 flex-1 overflow-hidden rounded-full bg-muted">
        <div
          className="h-full rounded-full bg-primary transition-all"
          style={{ width: `${(value / max) * 100}%` }}
        />
      </div>
      <span className="font-display text-lg font-bold">{label}</span>
    </div>
  );
}
