import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { useEffect, useState } from "react";
import { ITEMS, MATCH_A, MATCH_B, FEEDBACK_GOOD, FEEDBACK_TRY, toBn } from "@/lib/assessment-data";
import { useProgress, saveResult, starsFor } from "@/lib/progress";
import { Guide, Stars, Speak, PlayButton } from "@/components/play/ui";
import * as G from "@/components/play/games";

export const Route = createFileRoute("/item/$itemId")({
  loader: ({ params }) => {
    const item = ITEMS.find((i) => String(i.id) === params.itemId);
    if (!item) throw notFound();
    return { item };
  },
  head: ({ loaderData }) => {
    const t = loaderData
      ? `কাজ ${loaderData.item.id}: ${loaderData.item.title} — পরিবেশ বন্ধু`
      : "কাজ — পরিবেশ বন্ধু";
    const d = loaderData?.item.instruction ?? "প্রথম শ্রেণির মূল্যায়ন খেলা";
    return {
      meta: [
        { title: t },
        { name: "description", content: d },
        { property: "og:title", content: t },
        { property: "og:description", content: d },
        { property: "og:type", content: "website" },
        { name: "twitter:card", content: "summary" },
      ],
    };
  },
  component: ItemPage,
});

function ItemPage() {
  const { item } = Route.useLoaderData();
  const progress = useProgress();
  const result = progress[item.id];
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  const submit: G.Submit = (r) => saveResult(item.id, r);
  const next = ITEMS.find((i) => i.id === item.id + 1);

  const game = {
    sort: <G.SortGame onSubmit={submit} />,
    match: <G.MatchGame data={MATCH_A} onSubmit={submit} />,
    match2: <G.MatchGame data={MATCH_B} onSubmit={submit} />,
    explore: <G.ExploreGame onSubmit={submit} />,
    draw: <G.DrawGame onSubmit={submit} />,
    mcq: <G.McqGame onSubmit={submit} />,
    fill: <G.FillGame onSubmit={submit} />,
    tf: <G.TfGame onSubmit={submit} />,
    sentence: <G.SentenceGame onSubmit={submit} />,
    poster: <G.PosterGame onSubmit={submit} />,
  }[item.kind];

  const good = result && (result.pending || (result.score ?? 0) / result.max >= 0.6);
  const msg: string = result ? (good ? FEEDBACK_GOOD[item.id % 3]! : FEEDBACK_TRY) : "";

  return (
    <main className="mx-auto max-w-4xl space-y-5 px-4 py-6">
      <div className="flex items-center gap-3">
        <Link
          to="/play"
          aria-label="ফিরে যাও"
          className="tile flex h-12 w-12 items-center justify-center"
        >
          <ArrowLeft />
        </Link>
        <div className="flex-1">
          <p className="text-sm font-semibold text-muted-foreground">
            কাজ {toBn(item.id)} · {toBn(item.marks)} নম্বর
          </p>
          <h1 className="flex items-center gap-2 text-2xl font-extrabold sm:text-3xl">
            {item.emoji} {item.title}
          </h1>
        </div>
        <Speak text={item.title} />
      </div>

      {!ready ? (
        <div className="h-64" />
      ) : result ? (
        <div className="card-play animate-pop space-y-5 p-8 text-center">
          <div className="text-7xl">{good ? "🎉" : "🌱"}</div>
          <h2 className="flex items-center justify-center gap-3 text-3xl font-extrabold">
            {msg} <Speak text={msg} />
          </h2>
          <Stars n={starsFor(result)} size={44} />
          {result.pending ? (
            <p className="text-lg text-muted-foreground">
              তোমার কাজ জমা হয়েছে। শিক্ষক দেখে নম্বর দেবেন।
              {result.score !== null && <> (খেলায় পেয়েছ {toBn(result.score)} টি)</>}
            </p>
          ) : (
            <p className="font-display text-2xl font-bold">
              নম্বর: {toBn(result.score ?? 0)} / {toBn(result.max)}
            </p>
          )}
          {item.kind === "draw" || item.kind === "poster" ? (
            (result.response as { svg?: string })?.svg ? (
              <div
                className="mx-auto max-w-md overflow-hidden rounded-2xl border-4 border-border bg-card"
                dangerouslySetInnerHTML={{ __html: (result.response as { svg: string }).svg }}
              />
            ) : null
          ) : null}
          <div className="flex flex-wrap justify-center gap-3">
            <Link to="/play">
              <PlayButton variant="ghost">সব কাজ</PlayButton>
            </Link>
            {next && (
              <Link to="/item/$itemId" params={{ itemId: String(next.id) }}>
                <PlayButton>পরের কাজ ▶</PlayButton>
              </Link>
            )}
          </div>
        </div>
      ) : (
        <>
          <Guide text={item.instruction} />
          <div key={item.id}>{game}</div>
        </>
      )}
    </main>
  );
}
