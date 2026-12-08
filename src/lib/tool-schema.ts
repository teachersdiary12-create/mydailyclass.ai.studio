// Data-driven chapter assessment ("tool") pasted by admins as JSON and stored in the database.
import type { SectionId } from "./assessment-data";
import type { Bin, BinCard, Q, SeqCard, PickQ } from "./c2ch22-data";

export type ToolItem = {
  kind: string;
  title: string;
  instruction: string;
  emoji: string;
  marks: number;
  section: SectionId;
  data: any;
};
export type Tool = {
  title: string;
  competency?: string | undefined;
  outcomes: string[];
  intro?: string | undefined;
  items: ToolItem[];
};

export const KINDS = [
  "bins",
  "sequence",
  "mcq",
  "tf",
  "fill",
  "match",
  "picks",
  "chooseone",
] as const;
const SECTIONS: SectionId[] = ["guide", "classroom", "practical", "test"];
export const TF_OPTS: [string, string][] = [
  ["শুদ্ধ", "✅"],
  ["অশুদ্ধ", "❌"],
];

/** Unique results item id for item n (1-based) of tool `code`, separate from built-in chapters. */
export const toolItemId = (code: number, n: number) => 1_000_000 + code * 100 + n;

const arr = (v: unknown): any[] => (Array.isArray(v) ? v : []);
const str = (v: unknown) => (typeof v === "string" ? v.trim() : "");
const opts = (o: unknown): [string, string][] =>
  arr(o).map((x) => (Array.isArray(x) ? [str(x[0]), str(x[1])] : [str(x), ""]));

export function validateTool(
  input: unknown,
): { ok: true; tool: Tool } | { ok: false; errors: string[] } {
  const e: string[] = [];
  let raw: any = input;
  if (typeof input === "string") {
    try {
      raw = JSON.parse(input.replace(/^\s*```(json)?/i, "").replace(/```\s*$/, ""));
    } catch {
      return { ok: false, errors: ["JSON সঠিক নয় — কমা, কোটেশন বা ব্র্যাকেট পরীক্ষা করুন।"] };
    }
  }
  if (!raw || typeof raw !== "object") return { ok: false, errors: ["JSON অবজেক্ট দরকার।"] };
  const items = arr(raw.items);
  if (!str(raw.title)) e.push("title নেই।");
  if (!items.length) e.push("items খালি।");
  if (items.length > 20) e.push("সর্বোচ্চ ২০টি কাজ দেওয়া যাবে।");

  const out: ToolItem[] = items.map((it: any, i: number) => {
    const p = `কাজ ${i + 1}: `;
    const kind = str(it?.kind);
    const d = it?.data ?? {};
    let data: any = d;
    if (!KINDS.includes(kind as any))
      e.push(p + `kind "${kind}" অচেনা। ব্যবহারযোগ্য: ${KINDS.join(", ")}`);
    if (!str(it?.title)) e.push(p + "title নেই।");
    if (kind === "bins") {
      const bins: Bin[] = arr(d.bins);
      const cards: BinCard[] = arr(d.cards);
      if (bins.length < 2) e.push(p + "কমপক্ষে ২টি bins দরকার।");
      if (!cards.length) e.push(p + "cards খালি।");
      cards.forEach((c) => {
        if (!bins.some((b) => b.id === c.bin))
          e.push(p + `কার্ড "${c.label}" এর bin "${c.bin}" মেলে না।`);
      });
      data = { bins, cards };
    } else if (kind === "sequence") {
      const cards: SeqCard[] = arr(d.cards);
      const correct = arr(d.correct).map(str);
      if (cards.length < 2) e.push(p + "cards কম।");
      correct.forEach((id) => {
        if (!cards.some((c) => c.id === id)) e.push(p + `correct এ "${id}" কার্ডে নেই।`);
      });
      data = {
        start: str(d.start) || "শুরু",
        end: str(d.end) || "শেষ",
        correct,
        cards,
        minCorrect: Number(d.minCorrect) || Math.min(4, correct.length),
        mode: d.mode === "roleplay" ? "roleplay" : "flow",
      };
    } else if (kind === "mcq" || kind === "tf") {
      const qs: Q[] = arr(d.qs).map((q: any) => ({
        q: str(q.q),
        options: kind === "tf" ? TF_OPTS : opts(q.options),
        answer: str(q.answer),
      }));
      if (!qs.length) e.push(p + "qs খালি।");
      qs.forEach((q, k) => {
        if (!q.options.some((o) => o[0] === q.answer))
          e.push(p + `প্রশ্ন ${k + 1} এর answer বিকল্পে নেই।`);
      });
      data = { qs };
    } else if (kind === "fill") {
      const fi = arr(d.items).map((x: any) => ({
        before: str(x.before),
        after: str(x.after),
        accept: arr(x.accept).map(str),
      }));
      const words = arr(d.words).map(str);
      if (!fi.length) e.push(p + "items খালি।");
      fi.forEach((x, k) => {
        if (!x.accept.some((a) => words.includes(a)))
          e.push(p + `শূন্যস্থান ${k + 1} এর উত্তর words এ নেই।`);
      });
      data = { items: fi, words };
    } else if (kind === "match") {
      const left = arr(d.left),
        right = arr(d.right),
        answer = d.answer ?? {};
      if (!left.length) e.push(p + "left খালি।");
      left.forEach((l: any) => {
        if (!right.some((r: any) => r.id === answer[l.id]))
          e.push(p + `"${l.label}" এর মিল answer এ নেই।`);
      });
      data = { left, right, answer };
    } else if (kind === "picks" || kind === "chooseone") {
      const qs: PickQ[] = arr(d.qs).map((q: any) => ({
        q: str(q.q),
        need: Number(q.need) || 1,
        options: arr(q.options).map((o: any) => ({ s: str(o.s), ok: !!o.ok })),
      }));
      if (!qs.length) e.push(p + "qs খালি।");
      qs.forEach((q, k) => {
        if (!q.options.some((o) => o.ok))
          e.push(p + `প্রশ্ন ${k + 1} এ কোনো সঠিক (ok:true) বিকল্প নেই।`);
      });
      data = { qs, perCorrect: Number(d.perCorrect) || 1, pending: !!d.pending };
    }
    return {
      kind,
      data,
      title: str(it?.title),
      instruction: str(it?.instruction) || "মনোযোগ দিয়ে শোনো, তারপর চাপ দাও।",
      emoji: str(it?.emoji) || "⭐",
      marks: Number(it?.marks) || 5,
      section: SECTIONS.includes(it?.section) ? it.section : "test",
    };
  });
  if (e.length) return { ok: false, errors: e };
  return {
    ok: true,
    tool: {
      title: str(raw.title),
      competency: str(raw.competency) || undefined,
      outcomes: arr(raw.outcomes).map(str),
      intro: str(raw.intro) || undefined,
      items: out,
    },
  };
}

export const AI_PROMPT = `তুমি একটি শিশুবান্ধব মূল্যায়ন JSON তৈরি করবে। নিচের প্রশ্নপত্র/পিডিএফ থেকে শুধু নিচের কাঠামোয় বৈধ JSON দাও, অন্য কোনো লেখা নয়।
নিয়ম: শিশুরা টাইপ করবে না, শুধু চাপ দেবে। section: guide | classroom | practical | test। kind এর তালিকা:
- bins: দুই ঘরে কার্ড সাজানো → data: {bins:[{id,title,emoji}], cards:[{id,label,emoji,bin}]}
- sequence: ধাপ সাজানো → data: {mode:"flow" বা "roleplay", start, end, correct:[কার্ড id ক্রমানুসারে], cards:[{id,label,emoji}], minCorrect}
- mcq: data: {qs:[{q, options:[["বিকল্প","ইমোজি"],...], answer:"সঠিক বিকল্প"}]}
- tf: শুদ্ধ/অশুদ্ধ → data: {qs:[{q, answer:"শুদ্ধ" বা "অশুদ্ধ"}]}
- fill: শূন্যস্থান → data: {items:[{before, after, accept:["উত্তর"]}], words:["শব্দব্যাংক"]}
- match: মিলকরণ → data: {left:[{id,label,emoji}], right:[{id,label,emoji}], answer:{"leftId":"rightId"}}
- picks: সঠিক বাক্যগুলো বাছাই → data: {perCorrect:1.25, pending:false, qs:[{q, need:2, options:[{s:"বাক্য", ok:true}]}]}
- chooseone: একটি সঠিক বাক্য বাছাই (শিক্ষক দেখবেন) → data: {qs:[{q, need:1, options:[{s, ok}]}]}

কাঠামো:
{
  "title": "ধারাবাহিক মূল্যায়ন টুলস",
  "competency": "যোগ্যতা",
  "outcomes": ["শিখনফল ১"],
  "intro": "শিশুর জন্য স্বাগত বার্তা",
  "items": [
    {"kind":"mcq","section":"test","title":"সঠিক উত্তরে টিক দাও","instruction":"প্রশ্নটি শোনো, সঠিক কার্ডে চাপ দাও।","emoji":"✅","marks":5,
     "data":{"qs":[{"q":"আগুন লাগলে কোন নম্বরে ফোন করবে?","options":[["৯৯৯","☎️"],["১২৩","🔢"]],"answer":"৯৯৯"}]}}
  ]
}`;
