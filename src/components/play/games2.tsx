import { useMemo, useState } from "react";
import { cn } from "@/lib/utils";
import { toBn, shuffle } from "@/lib/assessment-data";
import * as S from "@/lib/scoring";
import type { Bin, BinCard, Q, SeqCard, PickQ } from "@/lib/c2ch22-data";
import { Speak, PlayButton, Counter } from "./ui";
import type { Submit } from "./games";

/* Two-column sort */
export function BinsGame({
  data,
  onSubmit,
}: {
  data: { bins: Bin[]; cards: BinCard[] };
  onSubmit: Submit;
}) {
  const cards = useMemo(() => shuffle(data.cards), [data]);
  const [placed, setPlaced] = useState<Record<string, string>>({});
  const [sel, setSel] = useState<string | null>(null);
  const drop = (bin: string, id = sel) => {
    if (!id) return;
    setPlaced((p) => ({ ...p, [id]: bin }));
    setSel(null);
  };
  const remaining = cards.filter((c) => !placed[c.id]);
  const done = Object.keys(placed).length;
  const answer = Object.fromEntries(data.cards.map((c) => [c.id, c.bin]));
  const colors = ["bg-primary/15 border-primary", "bg-secondary/15 border-secondary"];
  return (
    <div className="space-y-5">
      <Counter value={done} max={cards.length} label={`${toBn(done)}/${toBn(cards.length)}`} />
      <div className="grid min-h-28 gap-3 sm:grid-cols-2">
        {remaining.map((c) => (
          <button
            key={c.id}
            type="button"
            draggable
            onDragStart={(e) => e.dataTransfer.setData("id", c.id)}
            onClick={() => setSel(sel === c.id ? null : c.id)}
            className={cn(
              "tile flex items-center gap-3 p-3 text-left",
              sel === c.id && "-translate-y-1 border-primary ring-4 ring-primary/30",
            )}
          >
            <span className="text-4xl">{c.emoji}</span>
            <span className="flex-1 text-lg font-semibold">{c.label}</span>
            <Speak text={c.label} size="sm" />
          </button>
        ))}
        {!remaining.length && (
          <p className="text-xl sm:col-span-2 text-center">সব কার্ড রাখা হয়েছে! 🎉</p>
        )}
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        {data.bins.map((b, i) => (
          <div
            key={b.id}
            role="button"
            tabIndex={0}
            onClick={() => drop(b.id)}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => drop(b.id, e.dataTransfer.getData("id"))}
            className={cn(
              "min-h-44 cursor-pointer rounded-3xl border-4 border-dashed p-4 transition",
              colors[i % 2],
              sel && "scale-[1.02]",
            )}
          >
            <div className="mb-2 flex items-center justify-between gap-2">
              <h3 className="text-xl font-bold">
                {b.emoji} {b.title}
              </h3>
              <Speak text={b.title} size="sm" />
            </div>
            <ol className="space-y-2">
              {cards
                .filter((c) => placed[c.id] === b.id)
                .map((c, k) => (
                  <li key={c.id}>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setPlaced(({ [c.id]: _, ...rest }) => rest);
                      }}
                      className="w-full rounded-xl bg-card px-3 py-2 text-left text-base shadow-pop"
                    >
                      {toBn(k + 1)}. {c.emoji} {c.label}
                    </button>
                  </li>
                ))}
            </ol>
          </div>
        ))}
      </div>
      <div className="flex justify-end">
        <PlayButton
          disabled={done < cards.length}
          onClick={() =>
            onSubmit({
              score: S.scoreBins(placed, answer),
              max: 5,
              pending: false,
              response: {
                lines: data.cards.map(
                  (c) => `${data.bins.find((b) => b.id === placed[c.id])?.title}: ${c.label}`,
                ),
              },
            })
          }
        >
          জমা দাও ✓
        </PlayButton>
      </div>
    </div>
  );
}

/* Ordered chain (role-play plan / flowchart) */
export function SequenceGame({
  data,
  mode,
  onSubmit,
}: {
  data: { start: string; end: string; correct: string[]; cards: SeqCard[]; minCorrect?: number };
  mode: "roleplay" | "flow";
  onSubmit: Submit;
}) {
  const cards = useMemo(() => shuffle(data.cards), [data]);
  const [chain, setChain] = useState<string[]>([]);
  const label = (id: string) => data.cards.find((c) => c.id === id)!;
  const min = data.minCorrect ?? 4;
  return (
    <div className="space-y-5">
      <div className="card-play flex flex-wrap items-center justify-center gap-2 p-4">
        <span className="rounded-full bg-primary px-4 py-2 font-bold text-primary-foreground">
          {data.start}
        </span>
        {chain.map((id) => (
          <span key={id} className="flex items-center gap-2">
            <span className="text-2xl text-muted-foreground">➜</span>
            <button
              type="button"
              onClick={() => setChain((c) => c.filter((x) => x !== id))}
              className="animate-pop rounded-2xl border-3 border-border bg-accent/40 px-3 py-2 font-semibold"
            >
              {label(id).emoji} {label(id).label}
            </button>
          </span>
        ))}
        <span className="text-2xl text-muted-foreground">➜</span>
        <span className="rounded-full bg-secondary px-4 py-2 font-bold text-secondary-foreground">
          {data.end}
        </span>
      </div>
      <p className="text-center text-muted-foreground">
        কার্ডে চাপ দিলে ধাপ যোগ হবে। সরাতে উপরের ধাপে চাপ দাও।
      </p>
      <div className="grid gap-3 sm:grid-cols-2">
        {cards
          .filter((c) => !chain.includes(c.id))
          .map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setChain((x) => [...x, c.id])}
              className="tile flex items-center gap-3 p-3 text-left"
            >
              <span className="text-4xl">{c.emoji}</span>
              <span className="flex-1 text-lg font-semibold">{c.label}</span>
              <Speak text={c.label} size="sm" />
            </button>
          ))}
      </div>
      <div className="flex justify-end">
        <PlayButton
          disabled={chain.length < min}
          onClick={() =>
            onSubmit({
              score: mode === "flow" ? S.scoreFlow(chain, data.correct, min) : null,
              max: 5,
              pending: true,
              response: { lines: chain.map((id, i) => `${toBn(i + 1)}. ${label(id).label}`) },
            })
          }
        >
          শিক্ষকের কাছে জমা দাও ✓
        </PlayButton>
      </div>
    </div>
  );
}

/* Generic one-at-a-time choice quiz (MCQ, শুদ্ধ/অশুদ্ধ) */
export function QuizGame({ qs, onSubmit }: { qs: Q[]; onSubmit: Submit }) {
  const [i, setI] = useState(0);
  const [ans, setAns] = useState<(string | undefined)[]>([]);
  const q = qs[i]!;
  const opts = useMemo(() => (q.options.length > 2 ? shuffle(q.options) : q.options), [q]);
  const choose = (v: string) =>
    setAns((a) => {
      const n = [...a];
      n[i] = v;
      return n;
    });
  const last = i === qs.length - 1;
  return (
    <div className="space-y-5">
      <Counter value={i + 1} max={qs.length} label={`${toBn(i + 1)}/${toBn(qs.length)}`} />
      <div className="card-play flex items-center gap-3 p-5">
        <h2 className="flex-1 text-2xl font-bold">{q.q}</h2>
        <Speak text={q.q} />
      </div>
      <div className={cn("grid gap-3", opts.length > 2 ? "sm:grid-cols-2" : "grid-cols-2")}>
        {opts.map(([l, e]) => (
          <button
            key={l}
            type="button"
            onClick={() => choose(l)}
            className={cn(
              "tile flex items-center gap-3 p-4 text-left",
              ans[i] === l && "border-primary bg-primary/15 ring-4 ring-primary/30",
            )}
          >
            <span className="text-4xl">{e}</span>
            <span className="flex-1 text-xl font-semibold">{l}</span>
          </button>
        ))}
      </div>
      <div className="flex justify-between">
        <PlayButton variant="ghost" disabled={i === 0} onClick={() => setI(i - 1)}>
          ◀ আগের
        </PlayButton>
        {last ? (
          <PlayButton
            disabled={ans.filter(Boolean).length < qs.length}
            onClick={() =>
              onSubmit({
                score: S.scoreChoices(
                  ans,
                  qs.map((x) => x.answer),
                ),
                max: 5,
                pending: false,
                response: ans,
              })
            }
          >
            জমা দাও ✓
          </PlayButton>
        ) : (
          <PlayButton disabled={!ans[i]} onClick={() => setI(i + 1)}>
            পরের ▶
          </PlayButton>
        )}
      </div>
    </div>
  );
}

/* Fill blanks from a word bank */
export function FillBankGame({
  items,
  words,
  onSubmit,
}: {
  items: { before: string; after: string; accept: string[] }[];
  words: string[];
  onSubmit: Submit;
}) {
  const bank = useMemo(() => shuffle(words), [words]);
  const [chosen, setChosen] = useState<(string | undefined)[]>([]);
  const [sel, setSel] = useState<string | null>(null);
  const put = (i: number) => {
    if (!sel) {
      setChosen((c) => {
        const n = [...c];
        n[i] = undefined;
        return n;
      });
      return;
    }
    setChosen((c) => {
      const n = c.map((x) => (x === sel ? undefined : x));
      n[i] = sel;
      return n;
    });
    setSel(null);
  };
  const done = chosen.filter(Boolean).length;
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap justify-center gap-3">
        {bank.map((w) => (
          <button
            key={w}
            type="button"
            onClick={() => setSel(sel === w ? null : w)}
            className={cn(
              "tile px-4 py-2 text-xl font-bold",
              chosen.includes(w) && "opacity-40",
              sel === w && "border-primary ring-4 ring-primary/30",
            )}
          >
            {w}
          </button>
        ))}
      </div>
      <ol className="space-y-3">
        {items.map((it, i) => (
          <li key={i} className="card-play flex flex-wrap items-center gap-2 p-4 text-xl">
            <span className="font-bold">{toBn(i + 1)}.</span>
            {it.before && <span>{it.before}</span>}
            <button
              type="button"
              onClick={() => put(i)}
              className={cn(
                "min-w-32 rounded-xl border-3 border-dashed px-3 py-1 font-bold",
                chosen[i] ? "border-primary bg-primary/15" : "border-border",
              )}
            >
              {chosen[i] ?? "_____"}
            </button>
            <span>{it.after}</span>
            <Speak size="sm" text={`${it.before} ${chosen[i] ?? "শূন্যস্থান"} ${it.after}`} />
          </li>
        ))}
      </ol>
      <div className="flex justify-end">
        <PlayButton
          disabled={done < items.length}
          onClick={() =>
            onSubmit({
              score: S.scoreFill(
                chosen,
                items.map((x) => x.accept),
              ),
              max: 5,
              pending: false,
              response: chosen,
            })
          }
        >
          জমা দাও ✓
        </PlayButton>
      </div>
    </div>
  );
}

/* Pick sentences, one or more questions */
export function PicksGame({
  qs,
  perCorrect,
  pending,
  onSubmit,
}: {
  qs: (PickQ & { map?: string })[];
  perCorrect: number;
  pending: boolean;
  onSubmit: Submit;
}) {
  const shuffled = useMemo(() => qs.map((q) => shuffle(q.options)), [qs]);
  const [picked, setPicked] = useState<string[][]>(qs.map(() => []));
  const toggle = (qi: number, s: string) =>
    setPicked((p) =>
      p.map((arr, k) =>
        k !== qi
          ? arr
          : arr.includes(s)
            ? arr.filter((x) => x !== s)
            : arr.length >= qs[qi]!.need
              ? arr
              : [...arr, s],
      ),
    );
  const ready = qs.every((q, k) => picked[k]!.length === q.need);
  return (
    <div className="space-y-6">
      {qs.map((q, qi) => (
        <div key={q.q} className="space-y-3">
          <div className="card-play flex items-center gap-3 p-4">
            <h2 className="flex-1 text-xl font-bold">{q.q}</h2>
            <span className="rounded-full bg-accent px-3 py-1 font-bold">
              {toBn(picked[qi]!.length)}/{toBn(q.need)}
            </span>
            <Speak text={q.q} />
          </div>
          {q.map && (
            <div className="flex flex-wrap items-center justify-center gap-2 rounded-3xl border-4 border-dashed border-primary/50 p-4">
              <span className="rounded-full bg-primary px-5 py-3 text-lg font-bold text-primary-foreground">
                🌊 {q.map}
              </span>
              {picked[qi]!.map((s) => (
                <span
                  key={s}
                  className="animate-pop rounded-full bg-accent/50 px-3 py-2 font-semibold"
                >
                  — {s}
                </span>
              ))}
            </div>
          )}
          <div className="grid gap-3 sm:grid-cols-2">
            {shuffled[qi]!.map((o) => (
              <button
                key={o.s}
                type="button"
                onClick={() => toggle(qi, o.s)}
                className={cn(
                  "tile flex items-center gap-3 p-3 text-left text-lg font-semibold",
                  picked[qi]!.includes(o.s) &&
                    "border-primary bg-primary/15 ring-4 ring-primary/30",
                )}
              >
                <span className="flex-1">{o.s}</span>
                <Speak text={o.s} size="sm" />
              </button>
            ))}
          </div>
        </div>
      ))}
      <div className="flex justify-end">
        <PlayButton
          disabled={!ready}
          onClick={() => {
            const score = qs.reduce(
              (t, q, k) =>
                t +
                S.scorePicks(
                  picked[k]!.map((s) => q.options.find((o) => o.s === s)!),
                  q.need,
                  perCorrect,
                ),
              0,
            );
            onSubmit({
              score: Math.min(score, 5),
              max: 5,
              pending,
              response: { lines: qs.flatMap((q, k) => [q.q, ...picked[k]!.map((s) => `• ${s}`)]) },
            });
          }}
        >
          {pending ? "শিক্ষকের কাছে জমা দাও ✓" : "জমা দাও ✓"}
        </PlayButton>
      </div>
    </div>
  );
}

/* Choose one of two descriptive questions */
export function ChooseOneGame({
  qs,
  onSubmit,
}: {
  qs: (PickQ & { map?: string })[];
  onSubmit: Submit;
}) {
  const [c, setC] = useState<number | null>(null);
  if (c === null)
    return (
      <div className="grid gap-4 sm:grid-cols-2">
        {qs.map((q, i) => (
          <button
            key={q.q}
            type="button"
            onClick={() => setC(i)}
            className="tile flex flex-col items-start gap-3 p-5 text-left"
          >
            <span className="text-5xl">{i === 0 ? "🗺️" : "📝"}</span>
            <span className="text-xl font-bold">{q.q}</span>
            <span className="font-semibold text-primary">এটি বেছে নাও ▶</span>
          </button>
        ))}
      </div>
    );
  return (
    <div className="space-y-4">
      <button type="button" onClick={() => setC(null)} className="text-primary underline">
        ← অন্য প্রশ্ন বেছে নাও
      </button>
      <PicksGame key={c} qs={[qs[c]!]} perCorrect={5 / qs[c]!.need} pending onSubmit={onSubmit} />
    </div>
  );
}
