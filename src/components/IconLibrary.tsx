import { useMemo, useState } from "react";
import { Check, Copy, FolderOpen, Search, Sparkles } from "lucide-react";
import { IconImage } from "@/components/IconImage";
import { toBn } from "@/lib/assessment-data";
import {
  ICON_CATEGORIES,
  getAllIcons,
  getCategoryCounts,
  searchIcons,
  type IconRecord,
} from "@/utils/iconHelpers";

export type IconLibraryProps = {
  icons?: IconRecord[] | undefined;
  onSelectIcon?: ((icon: IconRecord) => void) | undefined;
  compact?: boolean | undefined;
};

export function IconLibrary({
  icons: providedIcons,
  onSelectIcon,
  compact = false,
}: IconLibraryProps) {
  const allIcons = useMemo(() => providedIcons ?? getAllIcons(), [providedIcons]);
  const counts = useMemo(() => getCategoryCounts(allIcons), [allIcons]);

  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [query, setQuery] = useState("");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const filteredIcons = useMemo(
    () => searchIcons(query, selectedCategory, allIcons),
    [query, selectedCategory, allIcons],
  );

  const copyPath = async (icon: IconRecord) => {
    try {
      await navigator.clipboard.writeText(icon.imagePath);
      setCopiedId(icon.id);
      setTimeout(() => setCopiedId((prev) => (prev === icon.id ? null : prev)), 1500);
    } catch {
      // Fallback ignored when clipboard permission unavailable
    }
  };

  return (
    <section className="space-y-4">
      {/* Header & Search */}
      <div className="card-play space-y-4 p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-extrabold sm:text-2xl">
              🎨 আইকন লাইব্রেরি — শিক্ষক ডায়েরি
            </h2>
            <p className="text-xs font-medium text-muted-foreground sm:text-sm">
              মোট সংরক্ষিত আইকন: {toBn(allIcons.length)}টি · প্রদর্শিত: {toBn(filteredIcons.length)}টি
            </p>
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="বাংলা বা ইংরেজি নামে খুঁজুন…"
              className="w-full rounded-full border-2 border-border bg-background py-2 pl-9 pr-4 text-sm font-medium focus:border-primary focus:outline-none"
            />
          </div>
        </div>

        {/* Category filter tabs */}
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setSelectedCategory("all")}
            className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
              selectedCategory === "all"
                ? "bg-primary text-primary-foreground shadow-pop"
                : "bg-muted text-muted-foreground hover:text-foreground"
            }`}
          >
            সব ক্যাটাগরি ({toBn(allIcons.length)})
          </button>
          {ICON_CATEGORIES.map((cat) => {
            const count = counts[cat.id] ?? 0;
            const active = selectedCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(cat.id)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                  active
                    ? "bg-primary text-primary-foreground shadow-pop"
                    : "bg-muted text-muted-foreground hover:text-foreground"
                }`}
              >
                {cat.emoji} {cat.nameBn} ({toBn(count)})
              </button>
            );
          })}
        </div>
      </div>

      {/* Empty State when no icons imported yet or search has no match */}
      {allIcons.length === 0 ? (
        <div className="card-play space-y-4 p-6 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-accent text-accent-foreground">
            <FolderOpen className="h-7 w-7" />
          </div>
          <div className="space-y-1">
            <h3 className="font-display text-xl font-extrabold">
              আইকন ডাটাবেজ এখনো খালি (০টি আইকন)
            </h3>
            <p className="mx-auto max-w-xl text-sm text-muted-foreground">
              আইকনের ৭টি ক্যাটাগরি ফোল্ডার প্রস্তুত করা হয়েছে। সরবরাহকৃত ZIP ও Excel ফাইল আপলোড করে ডেটা
              যুক্ত করলেই এখানে সব আইকন স্বয়ংক্রিয়ভাবে প্রদর্শিত হবে।
            </p>
          </div>
          <div className="mx-auto grid max-w-3xl gap-2 text-left sm:grid-cols-2 lg:grid-cols-3">
            {ICON_CATEGORIES.map((cat) => (
              <div key={cat.id} className="rounded-xl border border-border bg-muted/30 p-3">
                <p className="text-sm font-bold">
                  {cat.emoji} {cat.nameBn}
                </p>
                <p className="text-xs text-muted-foreground">{cat.nameEn}</p>
                <p className="mt-1 truncate font-mono text-[11px] text-primary">
                  {cat.folderPath}/
                </p>
              </div>
            ))}
          </div>
        </div>
      ) : filteredIcons.length === 0 ? (
        <div className="card-play p-8 text-center text-sm font-semibold text-muted-foreground">
          “{query}” অনুসন্ধানের সাথে মিলে এমন কোনো আইকন পাওয়া যায়নি।
        </div>
      ) : (
        <div
          className={`grid gap-3 ${
            compact
              ? "grid-cols-2 sm:grid-cols-3 md:grid-cols-4"
              : "grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5"
          }`}
        >
          {filteredIcons.map((icon) => {
            const isCopied = copiedId === icon.id;
            return (
              <div
                key={icon.id}
                className="tile flex flex-col justify-between gap-2 p-3 text-center"
              >
                <div className="space-y-1.5">
                  <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-xl bg-muted/30 p-2">
                    <IconImage
                      iconId={icon.id}
                      imagePath={icon.imagePath}
                      alt={icon.nameBn || icon.nameEn}
                      className="h-16 w-16"
                      fallbackLabel={icon.nameBn || icon.id}
                    />
                  </div>
                  <p className="line-clamp-1 font-display text-sm font-extrabold">
                    {icon.nameBn || icon.nameEn}
                  </p>
                  {icon.nameEn && icon.nameBn && (
                    <p className="line-clamp-1 text-[11px] font-medium text-muted-foreground">
                      {icon.nameEn}
                    </p>
                  )}
                  <p className="truncate rounded bg-muted/60 px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
                    {icon.imagePath}
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-center gap-1.5 pt-1">
                  <button
                    type="button"
                    onClick={() => copyPath(icon)}
                    className="inline-flex items-center gap-1 rounded-full bg-muted px-2.5 py-1 text-[11px] font-bold hover:bg-muted/80"
                  >
                    {isCopied ? (
                      <>
                        <Check className="h-3 w-3 text-primary" /> কপি হয়েছে
                      </>
                    ) : (
                      <>
                        <Copy className="h-3 w-3" /> পাথ কপি
                      </>
                    )}
                  </button>
                  {onSelectIcon && (
                    <button
                      type="button"
                      onClick={() => onSelectIcon(icon)}
                      className="inline-flex items-center gap-1 rounded-full bg-primary px-2.5 py-1 text-[11px] font-bold text-primary-foreground"
                    >
                      <Sparkles className="h-3 w-3" /> ব্যবহার করুন
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
