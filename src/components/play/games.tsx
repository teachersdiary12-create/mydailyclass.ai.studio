import { useMemo, useState } from "react";
import { Check, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import * as D from "@/lib/assessment-data";
import { toBn, shuffle } from "@/lib/assessment-data";
import * as S from "@/lib/scoring";
import { Speak, PlayButton, Counter } from "./ui";
import { SceneBuilder, type SceneResult } from "./SceneBuilder";

export type Submit = (r: {
  score: number | null;
  max: number;
  pending: boolean;
  response: unknown;
}) => void;

/* ---------- Item 1: sort ---------- */
export function SortGame({ onSubmit }: { onSubmit: Submit }) {
  const items = useMemo(() => shuffle(D.SORT_ITEMS), []);
  const [placed, setPlaced] = useState<Record<string, string>>({});
  const [sel, setSel] = useState<string | null>(null);
  const drop = (basket: string, id = sel) => {
    if (!id) return;
    setPlaced((p) => ({ ...p, [id]: basket }));
    setSel(null);
  };
  const remaining = items.filter((i) => !placed[i.id]);
  const done = Object.keys(placed).length;
  const answer = Object.fromEntries(D.SORT_ITEMS.map((i) => [i.id, i.group]));

  return (
    <div className="space-y-5">
      <Counter value={done} max={10} label={`${toBn(done)}/১০`} />
      <div className="flex min-h-28 flex-wrap justify-center gap-3">
        {remaining.map((i) => (
          <button
            key={i.id}
            type="button"
            draggable
            onDragStart={(e) => e.dataTransfer.setData("id", i.id)}
            onClick={() => setSel(sel === i.id ? null : i.id)}
            className={cn(
              "tile flex w-28 flex-col items-center gap-1 p-3",
              sel === i.id && "-translate-y-1 border-primary ring-4 ring-primary/30",
            )}
          >
            <span className="text-5xl">{i.emoji}</span>
            <span className="flex items-center gap-1 text-base font-semibold">{i.label}</span>
          </button>
        ))}
        {!remaining.length && <p className="self-center text-xl">সব ছবি ঝুড়িতে রাখা হয়েছে! 🎉</p>}
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        {[
          { g: "n", t: "প্রাকৃতিক উপাদান", e: "🌿", c: "bg-primary/15 border-primary" },
          { g: "s", t: "সামাজিক উপাদান", e: "🏘️", c: "bg-secondary/15 border-secondary" },
        ].map((b) => (
          <div
            key={b.g}
            role="button"
            tabIndex={0}
            onClick={() => drop(b.g)}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => drop(b.g, e.dataTransfer.getData("id"))}
            className={cn(
              "min-h-44 cursor-pointer rounded-3xl border-4 border-dashed p-4 transition",
              b.c,
              sel && "scale-[1.02]",
            )}
          >
            <div className="mb-2 flex items-center justify-between">
              <h3 className="text-2xl font-bold">🧺 {b.t}</h3>
              <Speak text={b.t} size="sm" />
            </div>
            <div className="flex flex-wrap gap-2">
              {items
                .filter((i) => placed[i.id] === b.g)
                .map((i) => (
                  <button
                    key={i.id}
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setPlaced(({ [i.id]: _, ...rest }) => rest);
                    }}
                    className="rounded-xl bg-card px-2 py-1 text-lg shadow-pop"
                  >
                    {i.emoji} {i.label}
                  </button>
                ))}
            </div>
          </div>
        ))}
      </div>
      <div className="flex justify-end">
        <PlayButton
          disabled={done < 10}
          onClick={() =>
            onSubmit({
              score: S.scoreSort(placed, answer),
              max: 5,
              pending: false,
              response: placed,
            })
          }
        >
          জমা দাও ✓
        </PlayButton>
      </div>
    </div>
  );
}

/* ---------- Items 2 & 8: match ---------- */
const PAIR_COLORS = [
  "bg-primary/25 border-primary",
  "bg-secondary/25 border-secondary",
  "bg-accent/40 border-warning",
  "bg-sky border-sky-foreground",
  "bg-chart-5/25 border-chart-5",
];

export function MatchGame({ data, onSubmit }: { data: typeof D.MATCH_A; onSubmit: Submit }) {
  const right = useMemo(() => shuffle(data.right), [data]);
  const [pairs, setPairs] = useState<Record<string, string>>({});
  const [selL, setSelL] = useState<string | null>(null);
  const colorOf = (lid: string): string | undefined =>
    PAIR_COLORS[data.left.findIndex((l) => l.id === lid)];
  const leftForRight = (rid: string) => Object.keys(pairs).find((k) => pairs[k] === rid);

  const link = (lid: string, rid: string) => {
    setPairs((p) => {
      const n = { ...p };
      for (const k of Object.keys(n)) if (n[k] === rid) delete n[k];
      n[lid] = rid;
      return n;
    });
    setSelL(null);
  };
  const done = Object.keys(pairs).length;

  const Card = ({
    it,
    active,
    color,
    onClick,
    ...rest
  }: {
    it: { label: string; emoji: string };
    active?: boolean;
    color?: string | undefined;
    onClick: () => void;
  } & React.HTMLAttributes<HTMLDivElement>) => (
    <div
      role="button"
      tabIndex={0}
      onClick={onClick}
      {...rest}
      className={cn(
        "tile flex cursor-pointer items-center gap-3 p-3",
        color,
        active && "ring-4 ring-primary/40",
      )}
    >
      <span className="text-4xl">{it.emoji}</span>
      <span className="flex-1 text-lg font-semibold">{it.label}</span>
      <Speak text={it.label} size="sm" />
    </div>
  );

  return (
    <div className="space-y-5">
      <Counter value={done} max={5} label={`${toBn(done)}/৫`} />
      <div className="grid grid-cols-2 gap-4 sm:gap-10">
        <div className="space-y-3">
          {data.left.map((l) => (
            <Card
              key={l.id}
              it={l}
              active={selL === l.id}
              color={pairs[l.id] ? colorOf(l.id) : undefined}
              onClick={() => setSelL(l.id)}
              draggable
              onDragStart={(e) => e.dataTransfer.setData("id", l.id)}
            />
          ))}
        </div>
        <div className="space-y-3">
          {right.map((r) => {
            const lid = leftForRight(r.id);
            return (
              <Card
                key={r.id}
                it={r}
                color={lid ? colorOf(lid) : undefined}
                onClick={() => selL && link(selL, r.id)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => link(e.dataTransfer.getData("id"), r.id)}
              />
            );
          })}
        </div>
      </div>
      <p className="text-center text-muted-foreground">
        একই রঙের কার্ড মানে জোড়া মিলেছে। বদলাতে আবার চাপ দাও।
      </p>
      <div className="flex justify-end">
        <PlayButton
          disabled={done < 5}
          onClick={() =>
            onSubmit({
              score: S.scoreMatch(pairs, data.answer),
              max: 5,
              pending: false,
              response: pairs,
            })
          }
        >
          জমা দাও ✓
        </PlayButton>
      </div>
    </div>
  );
}

/* ---------- Item 3: explore ---------- */
export function ExploreGame({ onSubmit }: { onSubmit: Submit }) {
  const [found, setFound] = useState<string[]>([]);
  return (
    <div className="space-y-5">
      <Counter
        value={Math.min(found.length, 5)}
        max={5}
        label={`${toBn(found.length)} টি পেয়েছি`}
      />
      <div className="bg-yard relative aspect-[4/3] w-full overflow-hidden rounded-3xl border-4 border-border sm:aspect-[16/9]">
        <div className="absolute left-1/2 top-[18%] -translate-x-1/2 text-7xl" aria-hidden>
          🏫
        </div>
        <div className="absolute right-[6%] top-[4%] text-5xl" aria-hidden>
          ☁️
        </div>
        {D.EXPLORE.map((o) => {
          const f = found.includes(o.id);
          return (
            <button
              key={o.id}
              type="button"
              aria-label={o.label}
              onClick={() => !f && setFound([...found, o.id])}
              className={cn(
                "absolute -translate-x-1/2 -translate-y-1/2 rounded-full p-1 text-5xl transition sm:text-6xl",
                f && "animate-pop bg-card/70 ring-4 ring-primary",
              )}
              style={{ left: `${o.x}%`, top: `${o.y}%` }}
            >
              {o.emoji}
            </button>
          );
        })}
      </div>
      <div className="card-play p-4">
        <h3 className="mb-2 text-xl font-bold">খুঁজে পাওয়া তালিকা</h3>
        <div className="flex flex-wrap gap-2">
          {D.EXPLORE.map((o) => (
            <span
              key={o.id}
              className={cn(
                "rounded-full border-2 px-3 py-1 text-lg",
                found.includes(o.id)
                  ? "border-primary bg-primary/15"
                  : "border-border text-muted-foreground",
              )}
            >
              {found.includes(o.id) ? "✓" : "?"} {found.includes(o.id) ? o.label : "......"}
            </span>
          ))}
        </div>
      </div>
      <div className="flex justify-end">
        <PlayButton
          disabled={found.length < 1}
          onClick={() =>
            onSubmit({
              score: S.scoreExplore(found),
              max: 5,
              pending: true,
              response: { found, method: "simulation" },
            })
          }
        >
          জমা দাও ✓
        </PlayButton>
      </div>
    </div>
  );
}

/* ---------- Item 4: draw ---------- */
export function DrawGame({ onSubmit }: { onSubmit: Submit }) {
  const [r, setR] = useState<SceneResult>({ svg: "", natural: 0, social: 0, count: 0 });
  return (
    <div className="space-y-4">
      <SceneBuilder stickers={D.STICKERS_DRAW} bgClass="bg-card" onChange={setR} />
      <div className="flex flex-wrap gap-3 text-lg">
        <span
          className={cn(
            "rounded-full border-2 px-3 py-1",
            r.natural >= 2 ? "border-primary bg-primary/15" : "border-border",
          )}
        >
          🌿 প্রাকৃতিক: {toBn(r.natural)}/২
        </span>
        <span
          className={cn(
            "rounded-full border-2 px-3 py-1",
            r.social >= 2 ? "border-secondary bg-secondary/15" : "border-border",
          )}
        >
          🏘️ সামাজিক: {toBn(r.social)}/২
        </span>
      </div>
      <div className="flex justify-end">
        <PlayButton
          disabled={r.count < 1}
          onClick={() => onSubmit({ score: null, max: 5, pending: true, response: r })}
        >
          ছবি জমা দাও ✓
        </PlayButton>
      </div>
    </div>
  );
}

/* ---------- Item 5: MCQ ---------- */
export function McqGame({ onSubmit }: { onSubmit: Submit }) {
  const [i, setI] = useState(0);
  const [chosen, setChosen] = useState<string[]>([]);
  const [pick, setPick] = useState<string | null>(null);
  const q = D.MCQ[i]!;
  const confirm = () => {
    const next = [...chosen, pick!];
    setChosen(next);
    setPick(null);
    if (i === 4)
      onSubmit({
        score: S.scoreChoices(
          next,
          D.MCQ.map((m) => m.answer),
        ),
        max: 5,
        pending: false,
        response: next,
      });
    else setI(i + 1);
  };
  return (
    <div className="space-y-5">
      <Counter value={i} max={5} label={`প্রশ্ন ${toBn(i + 1)}/৫`} />
      <div className="card-play flex items-center gap-3 p-5">
        <h2 className="flex-1 text-2xl font-bold">{q.q}</h2>
        <Speak text={q.q} />
      </div>
      <div className="grid grid-cols-2 gap-4">
        {q.options.map(([label, e]) => (
          <div
            key={label}
            role="button"
            tabIndex={0}
            onClick={() => setPick(label)}
            className={cn(
              "tile flex cursor-pointer flex-col items-center gap-2 p-5",
              pick === label && "border-primary bg-primary/15 ring-4 ring-primary/30",
            )}
          >
            <span className="text-6xl">{e}</span>
            <span className="flex items-center gap-2 text-xl font-bold">
              {label} <Speak text={label} size="sm" />
            </span>
          </div>
        ))}
      </div>
      <div className="flex justify-end">
        <PlayButton disabled={!pick} onClick={confirm}>
          {i === 4 ? (
            "জমা দাও ✓"
          ) : (
            <>
              নিশ্চিত করো <ChevronRight className="inline" />
            </>
          )}
        </PlayButton>
      </div>
    </div>
  );
}

/* ---------- Item 6: fill ---------- */
export function FillGame({ onSubmit }: { onSubmit: Submit }) {
  const [ans, setAns] = useState<(string | undefined)[]>([]);
  const [word, setWord] = useState<string | null>(null);
  const bank = useMemo(() => shuffle(D.WORD_BANK), []);
  const put = (idx: number, w = word) => {
    if (!w) return;
    const n = [...ans];
    n[idx] = w;
    setAns(n);
    setWord(null);
  };
  const filled = ans.filter(Boolean).length;
  return (
    <div className="space-y-5">
      <Counter value={filled} max={5} label={`${toBn(filled)}/৫`} />
      <div className="card-play sticky top-2 z-10 flex flex-wrap justify-center gap-3 p-4">
        {bank.map((w) => (
          <button
            key={w}
            type="button"
            draggable
            onDragStart={(e) => e.dataTransfer.setData("w", w)}
            onClick={() => setWord(word === w ? null : w)}
            className={cn(
              "tile px-5 py-3 text-xl font-bold",
              word === w && "border-primary bg-primary/15 ring-4 ring-primary/30",
            )}
          >
            {w}
          </button>
        ))}
      </div>
      <div className="space-y-3">
        {D.FILL.map((f, idx) => {
          const sentence = `${f.before} ${ans[idx] ?? "ফাঁকা"} ${f.after}`;
          return (
            <div
              key={idx}
              className="card-play flex flex-wrap items-center gap-2 p-4 text-xl leading-loose"
            >
              <span className="font-bold text-muted-foreground">{toBn(idx + 1)}.</span>
              {f.before && <span>{f.before}</span>}
              <button
                type="button"
                onClick={() => put(idx)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => put(idx, e.dataTransfer.getData("w"))}
                className={cn(
                  "min-w-28 rounded-xl border-4 border-dashed px-3 py-1 font-bold",
                  ans[idx] ? "border-primary bg-primary/15" : "border-warning bg-accent/20",
                  word && "animate-pulse",
                )}
              >
                {ans[idx] ?? "  ?  "}
              </button>
              <span>{f.after}</span>
              <Speak text={sentence} size="sm" className="ml-auto" />
            </div>
          );
        })}
      </div>
      <div className="flex justify-end">
        <PlayButton
          disabled={filled < 5}
          onClick={() =>
            onSubmit({
              score: S.scoreFill(
                ans,
                D.FILL.map((f) => f.accept),
              ),
              max: 5,
              pending: false,
              response: ans,
            })
          }
        >
          জমা দাও ✓
        </PlayButton>
      </div>
    </div>
  );
}

/* ---------- Item 7: true/false ---------- */
export function TfGame({ onSubmit }: { onSubmit: Submit }) {
  const [i, setI] = useState(0);
  const [chosen, setChosen] = useState<string[]>([]);
  const t = D.TF[i]!;
  const choose = (a: string) => {
    const next = [...chosen, a];
    setChosen(next);
    if (i === 4)
      onSubmit({
        score: S.scoreChoices(
          next,
          D.TF.map((x) => x.a),
        ),
        max: 5,
        pending: false,
        response: next,
      });
    else setI(i + 1);
  };
  return (
    <div className="space-y-6">
      <Counter value={i} max={5} label={`${toBn(i + 1)}/৫`} />
      <div key={i} className="card-play animate-pop flex min-h-40 items-center gap-4 p-6">
        <p className="flex-1 text-center text-2xl font-bold leading-relaxed sm:text-3xl">{t.s}</p>
        <Speak text={t.s} />
      </div>
      <div className="grid grid-cols-2 gap-4">
        <button
          type="button"
          onClick={() => choose("শুদ্ধ")}
          className="tile flex flex-col items-center gap-2 border-primary bg-primary/15 p-6 font-display text-3xl font-bold"
        >
          <span className="text-6xl">✓</span>শুদ্ধ
        </button>
        <button
          type="button"
          onClick={() => choose("অশুদ্ধ")}
          className="tile flex flex-col items-center gap-2 border-secondary bg-secondary/15 p-6 font-display text-3xl font-bold"
        >
          <span className="text-6xl">✗</span>অশুদ্ধ
        </button>
      </div>
    </div>
  );
}

/* ---------- Item 9: sentence selection ---------- */
function SentencePicker({
  options,
  value,
  onChange,
  limit = 4,
}: {
  options: string[];
  value: string[];
  onChange: (v: string[]) => void;
  limit?: number;
}) {
  return (
    <div className="space-y-3">
      {options.map((s) => {
        const on = value.includes(s);
        return (
          <div
            key={s}
            role="button"
            tabIndex={0}
            onClick={() =>
              on
                ? onChange(value.filter((x) => x !== s))
                : value.length < limit && onChange([...value, s])
            }
            className={cn(
              "tile flex cursor-pointer items-center gap-3 p-4",
              on && "border-primary bg-primary/15",
              !on && value.length >= limit && "opacity-50",
            )}
          >
            <span
              className={cn(
                "flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-4",
                on ? "border-primary bg-primary text-primary-foreground" : "border-border",
              )}
            >
              {on && <Check className="h-5 w-5" />}
            </span>
            <span className="flex-1 text-xl">{s}</span>
            <Speak text={s} size="sm" />
          </div>
        );
      })}
    </div>
  );
}

export function SentenceGame({ onSubmit }: { onSubmit: Submit }) {
  const opts = useMemo(() => D.SENTENCE_QS.map((q) => shuffle(q.options)), []);
  const [step, setStep] = useState(0);
  const [sel, setSel] = useState<[string[], string[]]>([[], []]);
  const q = D.SENTENCE_QS[step]!;
  const correct = (k: number) => D.SENTENCE_QS[k]!.options.slice(0, 4);
  const next = () => {
    if (step === 0) return setStep(1);
    const a = S.scoreSentences(sel[0], correct(0));
    const b = S.scoreSentences(sel[1], correct(1));
    onSubmit({
      score: a + b,
      max: 5,
      pending: false,
      response: { a: { selected: sel[0], score: a }, b: { selected: sel[1], score: b } },
    });
  };
  return (
    <div className="space-y-5">
      <div className="card-play flex items-center gap-3 p-5">
        <span className="font-display text-2xl font-bold text-primary">
          {step === 0 ? "ক" : "খ"}
        </span>
        <h2 className="flex-1 text-2xl font-bold">{q.q}</h2>
        <Speak text={q.q} />
      </div>
      <Counter
        value={sel[step as 0 | 1].length}
        max={4}
        label={`${toBn(sel[step as 0 | 1].length)}/৪`}
      />
      <SentencePicker
        options={opts[step]!}
        value={sel[step as 0 | 1]}
        onChange={(v) => setSel((s) => (step === 0 ? [v, s[1]] : [s[0], v]))}
      />
      <div className="flex justify-end">
        <PlayButton disabled={sel[step as 0 | 1].length !== 4} onClick={next}>
          {step === 0 ? (
            <>
              পরের প্রশ্ন <ChevronRight className="inline" />
            </>
          ) : (
            "জমা দাও ✓"
          )}
        </PlayButton>
      </div>
    </div>
  );
}

/* ---------- Item 10: poster or concept ---------- */
export function PosterGame({ onSubmit }: { onSubmit: Submit }) {
  const [mode, setMode] = useState<"poster" | "concept" | null>(null);
  const [scene, setScene] = useState<SceneResult>({ svg: "", natural: 0, social: 0, count: 0 });
  const [slogan, setSlogan] = useState<string | null>(null);
  const concept = useMemo(() => shuffle(D.CONCEPT_OPTIONS.map((c) => c.s)), []);
  const [picked, setPicked] = useState<string[]>([]);

  if (!mode)
    return (
      <div className="grid gap-4 sm:grid-cols-2">
        <button
          type="button"
          onClick={() => setMode("poster")}
          className="tile flex flex-col items-center gap-3 p-8"
        >
          <span className="text-7xl">🖼️</span>
          <span className="font-display text-2xl font-bold">ক) পোস্টার বানাই</span>
          <span className="text-lg text-muted-foreground">আমাদের পরিবেশ, আমাদের দায়িত্ব</span>
        </button>
        <button
          type="button"
          onClick={() => setMode("concept")}
          className="tile flex flex-col items-center gap-3 p-8"
        >
          <span className="text-7xl">🌏</span>
          <span className="font-display text-2xl font-bold">খ) পরিবেশ বললেই কী বুঝি?</span>
          <span className="text-lg text-muted-foreground">সঠিক বাক্য বেছে নাও</span>
        </button>
      </div>
    );

  if (mode === "poster")
    return (
      <div className="space-y-4">
        <h2 className="text-center text-3xl font-bold text-primary">
          আমাদের পরিবেশ, আমাদের দায়িত্ব
        </h2>
        <SceneBuilder stickers={D.STICKERS_POSTER} bgClass="bg-yard" onChange={setScene}>
          {slogan && (
            <div className="pointer-events-none absolute inset-x-0 bottom-3 mx-auto w-fit rounded-xl bg-card/90 px-4 py-2 text-center text-lg font-bold">
              {slogan}
            </div>
          )}
        </SceneBuilder>
        <h3 className="text-xl font-bold">একটি স্লোগান বেছে নাও</h3>
        <div className="space-y-2">
          {D.SLOGANS.map((s) => (
            <div
              key={s}
              role="button"
              tabIndex={0}
              onClick={() => setSlogan(s)}
              className={cn(
                "tile flex cursor-pointer items-center gap-3 p-3 text-lg",
                slogan === s && "border-primary bg-primary/15",
              )}
            >
              <span className="flex-1">{s}</span>
              <Speak text={s} size="sm" />
            </div>
          ))}
        </div>
        <div className="flex justify-between">
          <PlayButton variant="ghost" onClick={() => setMode(null)}>
            ← অন্য কাজ
          </PlayButton>
          <PlayButton
            disabled={scene.count < 1 || !slogan}
            onClick={() =>
              onSubmit({
                score: null,
                max: 5,
                pending: true,
                response: { option: "poster", ...scene, slogan },
              })
            }
          >
            পোস্টার জমা দাও ✓
          </PlayButton>
        </div>
      </div>
    );

  return (
    <div className="space-y-4">
      <div className="card-play flex items-center gap-3 p-5">
        <h2 className="flex-1 text-2xl font-bold">
          পরিবেশ বলতে কী বোঝ? প্রাকৃতিক ও সামাজিক পরিবেশের দুটি করে উদাহরণ নির্বাচন করো।
        </h2>
        <Speak text="পরিবেশ বলতে কী বোঝ? প্রাকৃতিক ও সামাজিক পরিবেশের দুটি করে উদাহরণ নির্বাচন করো।" />
      </div>
      <Counter value={picked.length} max={5} label={`${toBn(picked.length)}/৫`} />
      <SentencePicker options={concept} value={picked} onChange={setPicked} limit={5} />
      <div className="flex justify-between">
        <PlayButton variant="ghost" onClick={() => setMode(null)}>
          ← অন্য কাজ
        </PlayButton>
        <PlayButton
          disabled={picked.length < 1}
          onClick={() =>
            onSubmit({
              score: null,
              max: 5,
              pending: true,
              response: { option: "concept", picked },
            })
          }
        >
          জমা দাও ✓
        </PlayButton>
      </div>
    </div>
  );
}
