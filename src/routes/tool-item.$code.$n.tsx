import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { useEffect, useState } from "react";
import { toBn } from "@/lib/assessment-data";
import { fetchToolByCode, type ToolRow } from "@/lib/tools-db";
import { toolItemId } from "@/lib/tool-schema";
import { useProgress, saveResult, starsFor } from "@/lib/progress";
import { Guide, Stars, Speak, PlayButton } from "@/components/play/ui";
import { ToolGame } from "@/components/play/ToolGame";

export const Route = createFileRoute("/tool-item/$code/$n")({
  head: () => ({
    meta: [
      { title: "মূল্যায়নের কাজ — পরিবেশ বন্ধু" },
      { name: "description", content: "চাপ দিয়ে উত্তর দাও, বাংলায় শোনো।" },
      { property: "og:title", content: "মূল্যায়নের কাজ" },
      { property: "og:description", content: "চাপ দিয়ে উত্তর দাও, বাংলায় শোনো।" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ItemPage,
});

function ItemPage() {
  const { code, n } = Route.useParams();
  const [row, setRow] = useState<ToolRow | null | undefined>(undefined);
  useEffect(() => {
    fetchToolByCode(Number(code)).then(setRow);
  }, [code]);
  const progress = useProgress();
  const idx = Number(n);
  if (row === undefined) return <main className="p-10" />;
  const item = row?.tool.items[idx - 1];
  if (!row || !item)
    return (
      <main className="p-10 text-center">
        কাজটি পাওয়া যায়নি।{" "}
        <Link to="/" className="text-primary underline">
          হোম
        </Link>
      </main>
    );
  const id = toolItemId(row.code, idx);
  const result = progress[id];
  const hasNext = idx < row.tool.items.length;
  const good = result && (result.pending || (result.score ?? 0) / result.max >= 0.6);
  const msg = result ? (good ? "খুব ভালো!" : "আবার চেষ্টা করো, তুমি পারবে!") : "";
  const lines = (result?.response as { lines?: string[] } | null)?.lines;

  return (
    <main className="mx-auto max-w-4xl space-y-5 px-4 py-6">
      <div className="flex items-center gap-3">
        <Link
          to="/tool/$code"
          params={{ code }}
          aria-label="ফিরে যাও"
          className="tile flex h-12 w-12 items-center justify-center"
        >
          <ArrowLeft />
        </Link>
        <div className="flex-1">
          <p className="text-sm font-semibold text-muted-foreground">
            কাজ {toBn(idx)} · {toBn(item.marks)} নম্বর
          </p>
          <h1 className="text-2xl font-extrabold sm:text-3xl">
            {item.emoji} {item.title}
          </h1>
        </div>
        <Speak text={item.title} />
      </div>
      {result ? (
        <div className="card-play animate-pop space-y-5 p-8 text-center">
          <div className="text-7xl">{good ? "🎉" : "🌱"}</div>
          <h2 className="flex items-center justify-center gap-3 text-3xl font-extrabold">
            {msg} <Speak text={msg} />
          </h2>
          <Stars n={starsFor(result)} size={44} />
          {result.pending ? (
            <p className="text-lg text-muted-foreground">
              তোমার কাজ জমা হয়েছে। শিক্ষক দেখে নম্বর দেবেন।
            </p>
          ) : (
            <p className="font-display text-2xl font-bold">
              নম্বর: {toBn(result.score ?? 0)} / {toBn(result.max)}
            </p>
          )}
          {lines && (
            <ul className="mx-auto max-w-md space-y-1 text-left">
              {lines.map((l, i) => (
                <li key={i}>{l}</li>
              ))}
            </ul>
          )}
          <div className="flex flex-wrap justify-center gap-3">
            <Link to="/tool/$code" params={{ code }}>
              <PlayButton variant="ghost">সব কাজ</PlayButton>
            </Link>
            {hasNext && (
              <Link to="/tool-item/$code/$n" params={{ code, n: String(idx + 1) }}>
                <PlayButton>পরের কাজ ▶</PlayButton>
              </Link>
            )}
          </div>
        </div>
      ) : (
        <>
          <Guide text={item.instruction} />
          <p className="text-center text-sm text-muted-foreground">
            একবার জমা দিলে আর বদলানো যাবে না।
          </p>
          <div key={id}>
            <ToolGame
              item={item}
              onSubmit={(r) =>
                saveResult(id, {
                  ...r,
                  max: item.marks,
                  score: r.score == null ? null : Math.min(r.score, item.marks),
                })
              }
            />
          </div>
        </>
      )}
    </main>
  );
}
