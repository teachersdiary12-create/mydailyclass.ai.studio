import { useEffect, useState } from "react";
import { ImageOff } from "lucide-react";
import { getIconById, getIconImagePath } from "@/utils/iconHelpers";

export type IconImageProps = {
  iconId?: string | undefined;
  imagePath?: string | undefined;
  alt?: string | undefined;
  width?: number | string | undefined;
  height?: number | string | undefined;
  className?: string | undefined;
  fallbackLabel?: string | undefined;
};

export function IconImage({
  iconId,
  imagePath,
  alt,
  width,
  height,
  className = "",
  fallbackLabel,
}: IconImageProps) {
  const icon = iconId ? getIconById(iconId) : undefined;
  const src = getIconImagePath(icon?.imagePath ?? imagePath ?? "");
  const resolvedAlt = alt || icon?.nameBn || icon?.nameEn || "আইকন ছবি";

  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (!src || failed) {
    return (
      <div
        role="img"
        aria-label={resolvedAlt}
        style={{
          ...(width !== undefined ? { width } : {}),
          ...(height !== undefined ? { height } : {}),
        }}
        className={`flex flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-border bg-muted/40 p-2 text-center text-muted-foreground ${className}`}
      >
        <ImageOff className="h-5 w-5 opacity-70" />
        {(fallbackLabel || icon?.nameBn) && (
          <span className="line-clamp-1 text-[11px] font-semibold">
            {fallbackLabel || icon?.nameBn}
          </span>
        )}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={resolvedAlt}
      width={width}
      height={height}
      loading="lazy"
      decoding="async"
      onError={() => setFailed(true)}
      className={`object-contain ${className}`}
    />
  );
}
