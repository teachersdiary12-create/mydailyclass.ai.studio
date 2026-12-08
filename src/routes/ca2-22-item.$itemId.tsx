import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { useEffect, useState } from "react";
import { toBn } from "@/lib/assessment-data";
import * as D from "@/lib/c2ch22-data";
import { useProgress, saveResult, starsFor } from "@/lib/progress";
import { Guide, Stars, Speak, PlayButton } from "@/components/play/ui";
import { MatchGame, type Submit } from "@/components/play/games";
import * as G from "@/components/play/games2";

const GOOD = ["খুব ভালো!", "চমৎকার চেষ্টা!", "অভিনন্দন!"];
const TRY = "আবার চেষ্টা করো, তুমি পারবে!";

export const Route = createFileRoute("/ca2-22-item/$itemId")({
  loader: ({ params }) => {
    const item = D.C2_ITEMS.find((i) => String(i.id) === params.itemId);
    if (!item) throw notFound();
    return { item };
  },
  head: ({ loaderData }) => {
    const t = loaderData
      ? `কাজ ${toBn(loaderData.item.id - 2200)}: ${loaderData.item.title} — জরুরি পরিস্থিতিতে করণীয়`
      : "কাজ — জরুরি পরিস্থিতিতে করণীয়";
    const d = loaderData?.item.instruction ?? "দ্বিতীয় শ্রেণির মূল্যায়ন খেলা";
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
  const submit: Submit = (r) => saveResult(item.id, r);
  const next = D.C2_ITEMS.find((i) => i.id === item.id + 1);

  const game = {
    bins1: <G.BinsGame data={D.BINS_FIRE} onSubmit={submit} />,
    bins2: <G.BinsGame data={D.BINS_WATER} onSubmit={submit} />,
    roleplay: <G.SequenceGame data={D.ROLEPLAY} mode="roleplay" onSubmit={submit} />,
    flow: <G.SequenceGame data={D.FLOW} mode="flow" onSubmit={submit} />,
    mcq: <G.QuizGame qs={D.C2_MCQ} onSubmit={submit} />,
    fill: <G.FillBankGame items={D.C2_FILL} words={D.C2_WORDS} onSubmit={submit} />,
    tf: <G.QuizGame qs={D.C2_TF} onSubmit={submit} />,
    match: <MatchGame data={D.C2_MATCH} onSubmit={submit} />,
    short: <G.PicksGame qs={D.C2_SHORT} perCorrect={1.25} pending={false} onSubmit={submit} />,
    desc: <G.ChooseOneGame qs={D.C2_DESC} onSubmit={submit} />,
  }[item.kind];

  const good = result && (result.pending || (result.score ?? 0) / result.max >= 0.6);
  const msg: string = result ? (good ? GOOD[item.id % 3]! : TRY) : "";
  const lines = (result?.response as { lines?: string[] } | null)?.lines;

  return (
    <main className="mx-auto max-w-4xl space-y-5 px-4 py-6">
      <div className="flex items-center gap-3">
        <Link
          to="/ca2-22"
          aria-label="ফিরে যাও"
          className="tile flex h-12 w-12 items-center justify-center"
        >
          <ArrowLeft />
        </Link>
        <div className="flex-1">
          <p className="text-sm font-semibold text-muted-foreground">
            কাজ {toBn(item.id - 2200)} · {toBn(item.marks)} নম্বর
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
            <Link to="/ca2-22">
              <PlayButton variant="ghost">সব কাজ</PlayButton>
            </Link>
            {next && (
              <Link to="/ca2-22-item/$itemId" params={{ itemId: String(next.id) }}>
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
          <div key={item.id}>{game}</div>
        </>
      )}
    </main>
  );
}
