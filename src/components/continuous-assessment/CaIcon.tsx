import { useState } from "react";
import { CA_ICON_PATHS, type CaIconKey } from "@/lib/continuous-assessment";

export type CaIconProps = {
  iconKey: CaIconKey;
  size?: 48 | 64 | 96;
  className?: string;
};

const SIZE_CLASSES: Record<48 | 64 | 96, string> = {
  48: "h-12 w-12",
  64: "h-16 w-16",
  96: "h-24 w-24",
};

export function CaIcon({ iconKey, size = 64, className = "" }: CaIconProps) {
  const entry = CA_ICON_PATHS[iconKey];
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        role="img"
        aria-label={`${entry.alt} — ${entry.path}`}
        title={`আইকন লোড হয়নি: ${entry.path}`}
        className={`flex shrink-0 items-center justify-center rounded-xl border border-destructive/50 bg-destructive/10 p-1 text-center text-[10px] font-bold leading-tight text-destructive ${SIZE_CLASSES[size]} ${className}`}
      >
        {entry.fileName}
      </div>
    );
  }

  return (
    <img
      src={entry.path}
      alt={entry.alt}
      width={size}
      height={size}
      loading="eager"
      decoding="async"
      onError={() => setFailed(true)}
      className={`shrink-0 object-contain ${SIZE_CLASSES[size]} ${className}`}
    />
  );
}
