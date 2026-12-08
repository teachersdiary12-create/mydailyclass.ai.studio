// Class 2 · সামাজিক বিজ্ঞান ও প্রাথমিক বিজ্ঞান · অধ্যায় ২২: জরুরি পরিস্থিতিতে করণীয় (ধারাবাহিক মূল্যায়ন টুলস-২২)
// Item ids 2201–2210 keep results separate from Class 1 (ids 1–10) in the same results table.
import type { SectionId } from "./assessment-data";

export const C2_META = {
  title: "ধারাবাহিক মূল্যায়ন টুলস-২২",
  className: "দ্বিতীয়",
  subject: "সামাজিক বিজ্ঞান ও প্রাথমিক বিজ্ঞান (সমন্বিত)",
  chapter: "একবিংশ অধ্যায়: জরুরি পরিস্থিতিতে করণীয়",
  subjectCompetency: "১০.১ জরুরি পরিস্থিতিতে (অগ্নিকাণ্ড ও পানিতে পড়া) নিজেকে এবং অন্যদেরকে রক্ষা করা।",
  outcomes: [
    "১০.১.১ জরুরি পরিস্থিতিতে নিজেকে ও অন্যকে রক্ষায় করণীয় উল্লেখ করতে পারবে।",
    "১০.১.২ জরুরি পরিস্থিতিতে নিজেকে ও অন্যদেরকে রক্ষা করতে সচেষ্ট হবে।",
  ],
};

export type C2Kind =
  "bins1" | "bins2" | "roleplay" | "flow" | "mcq" | "fill" | "tf" | "match" | "short" | "desc";

export const C2_ITEMS: {
  id: number;
  section: SectionId;
  kind: C2Kind;
  title: string;
  instruction: string;
  marks: number;
  emoji: string;
  teacher?: boolean;
}[] = [
  {
    id: 2201,
    section: "guide",
    kind: "bins1",
    title: "অগ্নিকাণ্ডে করণীয় চিহ্নিত করা",
    instruction:
      "কার্ডে চাপ দাও, তারপর সঠিক ঘরে চাপ দাও। কোনটি নিজেকে রক্ষায় আর কোনটি অন্যকে রক্ষায় করণীয়?",
    marks: 5,
    emoji: "🔥",
  },
  {
    id: 2202,
    section: "guide",
    kind: "bins2",
    title: "পানিতে পড়লে করণীয় চিহ্নিত করা",
    instruction: "কার্ডে চাপ দাও, তারপর সঠিক ঘরে চাপ দাও। নিজে পানিতে পড়লে আর অন্য কেউ পড়লে কী করবে?",
    marks: 5,
    emoji: "🌊",
  },
  {
    id: 2203,
    section: "classroom",
    kind: "roleplay",
    title: "ভূমিকাভিনয়: অগ্নিকাণ্ড",
    instruction:
      "বাড়িতে আগুন লেগেছে। দাদিকে নিয়ে নিরাপদে বের হওয়া আর প্রতিবেশী ও ফায়ার সার্ভিসকে খবর দেওয়ার ধাপগুলো সাজাও। তারপর দলে অভিনয় করে দেখাও।",
    marks: 5,
    emoji: "🎭",
    teacher: true,
  },
  {
    id: 2204,
    section: "practical",
    kind: "flow",
    title: "ফ্লো-চার্ট: ভূমিকম্পে করণীয়",
    instruction:
      "ভূমিকম্পের সময় নিরাপদ থাকার ধাপগুলো একটির পর একটি চাপ দিয়ে ফ্লো-চার্ট বানাও। কমপক্ষে চারটি ধাপ রাখো।",
    marks: 5,
    emoji: "🧭",
    teacher: true,
  },
  {
    id: 2205,
    section: "test",
    kind: "mcq",
    title: "সঠিক উত্তরে টিক চিহ্ন দাও",
    instruction: "প্রশ্নটি শোনো। সঠিক উত্তরের কার্ডে চাপ দাও।",
    marks: 5,
    emoji: "✅",
  },
  {
    id: 2206,
    section: "test",
    kind: "fill",
    title: "শূন্যস্থান পূরণ",
    instruction: "নিচের শব্দে চাপ দাও, তারপর ফাঁকা ঘরে চাপ দাও।",
    marks: 5,
    emoji: "🧩",
  },
  {
    id: 2207,
    section: "test",
    kind: "tf",
    title: "শুদ্ধ/অশুদ্ধ নির্ণয়",
    instruction: "বাক্যটি শোনো। ঠিক হলে শুদ্ধ, ভুল হলে অশুদ্ধ চাপ দাও।",
    marks: 5,
    emoji: "⚖️",
  },
  {
    id: 2208,
    section: "test",
    kind: "match",
    title: "মিলকরণ",
    instruction: "বাম পাশের শব্দের সাথে ডান পাশের মিল খুঁজে চাপ দাও।",
    marks: 5,
    emoji: "🔗",
  },
  {
    id: 2209,
    section: "test",
    kind: "short",
    title: "সংক্ষিপ্ত উত্তর",
    instruction: "প্রতিটি প্রশ্নে সঠিক দুটি বাক্য বেছে নাও। বাক্য শুনতে স্পিকারে চাপ দাও।",
    marks: 5,
    emoji: "💬",
  },
  {
    id: 2210,
    section: "test",
    kind: "desc",
    title: "বর্ণনামূলক প্রশ্ন (যেকোনো ১টি)",
    instruction: "দুটি প্রশ্নের যেকোনো একটি বেছে নাও, তারপর উত্তর সাজাও।",
    marks: 5,
    emoji: "🗺️",
    teacher: true,
  },
];

export type BinCard = { id: string; label: string; emoji: string; bin: string };
export type Bin = { id: string; title: string; emoji: string };

export const BINS_FIRE: { bins: Bin[]; cards: BinCard[] } = {
  bins: [
    { id: "self", title: "অগ্নিকাণ্ডে নিজেকে রক্ষায় করণীয়", emoji: "🧒" },
    { id: "other", title: "অগ্নিকাণ্ডে অন্যকে রক্ষায় করণীয়", emoji: "🤝" },
  ],
  cards: [
    { id: "f1", label: "ধোঁয়া থেকে বাঁচতে নিচু হয়ে বের হই", emoji: "🧎", bin: "self" },
    { id: "f2", label: "দ্রুত নিরাপদে ঘর থেকে বের হই", emoji: "🏃", bin: "self" },
    { id: "f3", label: "পোশাকে আগুন লাগলে মাটিতে গড়াগড়ি দিই", emoji: "🤸", bin: "self" },
    { id: "f4", label: "চিৎকার করে সবাইকে সতর্ক করি", emoji: "📢", bin: "other" },
    { id: "f5", label: "দাদি ও ছোটদের বের হতে সাহায্য করি", emoji: "👵", bin: "other" },
    { id: "f6", label: "৯৯৯ নম্বরে ফোন করে ফায়ার সার্ভিসকে খবর দিই", emoji: "☎️", bin: "other" },
  ],
};

export const BINS_WATER: { bins: Bin[]; cards: BinCard[] } = {
  bins: [
    { id: "self", title: "পানিতে নিজে পড়লে করণীয়", emoji: "🏊" },
    { id: "other", title: "অন্য কেউ পানিতে পড়লে করণীয়", emoji: "🛟" },
  ],
  cards: [
    { id: "w1", label: "ভয় না পেয়ে শান্ত থাকি", emoji: "😌", bin: "self" },
    { id: "w2", label: "হাত-পা নেড়ে ভেসে থাকার চেষ্টা করি", emoji: "👐", bin: "self" },
    { id: "w3", label: "জোরে চিৎকার করে সাহায্য চাই", emoji: "🗣️", bin: "self" },
    { id: "w4", label: "চিৎকার করে বড়দের ডেকে আনি", emoji: "🧑", bin: "other" },
    { id: "w5", label: "লম্বা লাঠি বা দড়ি এগিয়ে দিই", emoji: "🪢", bin: "other" },
    { id: "w6", label: "ভাসে এমন জিনিস (খালি কলস/বোতল) ছুড়ে দিই", emoji: "🫙", bin: "other" },
  ],
};

export type SeqCard = { id: string; label: string; emoji: string };
export const ROLEPLAY = {
  start: "আগুন!",
  end: "সবাই নিরাপদ",
  correct: ["r1", "r2", "r3", "r4", "r5", "r6"],
  cards: [
    { id: "r1", label: "আগুন দেখে শান্ত থাকি", emoji: "😌" },
    { id: "r2", label: "চিৎকার করে সবাইকে সতর্ক করি", emoji: "📢" },
    { id: "r3", label: "নাক-মুখ ঢেকে নিচু হয়ে চলি", emoji: "😷" },
    { id: "r4", label: "দাদিকে সাথে নিয়ে নিরাপদে বের হই", emoji: "👵" },
    { id: "r5", label: "প্রতিবেশীদের খবর দিই", emoji: "🏘️" },
    { id: "r6", label: "৯৯৯ নম্বরে ফায়ার সার্ভিসকে খবর দিই", emoji: "🚒" },
    { id: "rx1", label: "জিনিসপত্র গোছাতে থাকি", emoji: "🧳" },
    { id: "rx2", label: "লুকিয়ে বসে থাকি", emoji: "🙈" },
  ] as SeqCard[],
};

export const FLOW = {
  start: "শুরু",
  end: "শেষ",
  correct: ["e1", "e2", "e3", "e4"],
  minCorrect: 4,
  cards: [
    { id: "e1", label: "শান্ত থাকি", emoji: "😌" },
    { id: "e2", label: "শক্ত টেবিল বা খাটের নিচে আশ্রয় নিই", emoji: "🪑" },
    { id: "e3", label: "মাথা ঢেকে রাখি", emoji: "🙇" },
    { id: "e4", label: "কম্পন থামলে খোলা জায়গায় যাই", emoji: "🌳" },
    { id: "ex1", label: "লিফটে উঠি", emoji: "🛗" },
    { id: "ex2", label: "জানালার পাশে দাঁড়াই", emoji: "🪟" },
  ] as SeqCard[],
};

export type Q = { q: string; options: [string, string][]; answer: string };
export const C2_MCQ: Q[] = [
  {
    q: "বাড়িতে আগুন লাগলে প্রথমে কী করা উচিত?",
    options: [
      ["জিনিসপত্র গোছানো", "🧳"],
      ["কান্নাকাটি করা", "😭"],
      ["নিজেকে রক্ষা করা", "🛡️"],
      ["আগুন নেভাতে যাওয়া", "🧯"],
    ],
    answer: "নিজেকে রক্ষা করা",
  },
  {
    q: "জরুরি সেবার জন্য কোন নম্বরে ফোন করতে হয়?",
    options: [
      ["১১১", "☎️"],
      ["৩৩৩", "☎️"],
      ["৯৯৯", "☎️"],
      ["১০৯", "☎️"],
    ],
    answer: "৯৯৯",
  },
  {
    q: "পোশাকে আগুন লাগলে কী করতে হয়?",
    options: [
      ["দৌড় দেওয়া", "🏃"],
      ["দাঁড়িয়ে থাকা", "🧍"],
      ["পানিতে ঝাঁপ দেওয়া", "🌊"],
      ["মাটিতে গড়াগড়ি দেওয়া", "🤸"],
    ],
    answer: "মাটিতে গড়াগড়ি দেওয়া",
  },
  {
    q: "বন্যার সময় কোন জিনিসটি সাথে নেওয়া সবচেয়ে জরুরি?",
    options: [
      ["খেলনা", "🧸"],
      ["শুকনো খাবার ও বিশুদ্ধ পানি", "🍞"],
      ["দামী পোশাক", "👗"],
      ["টেলিভিশন", "📺"],
    ],
    answer: "শুকনো খাবার ও বিশুদ্ধ পানি",
  },
  {
    q: "ভূমিকম্পের সময় কোথায় আশ্রয় নেওয়া নিরাপদ?",
    options: [
      ["জানালার পাশে", "🪟"],
      ["লিফটের ভেতরে", "🛗"],
      ["শক্ত টেবিলের নিচে", "🪑"],
      ["ছাদের উপরে", "🏠"],
    ],
    answer: "শক্ত টেবিলের নিচে",
  },
];

export const TF_OPTS: [string, string][] = [
  ["শুদ্ধ", "✅"],
  ["অশুদ্ধ", "❌"],
];
export const C2_TF: Q[] = [
  { q: "আগুন নিয়ে খেলা করা নিরাপদ।", options: TF_OPTS, answer: "অশুদ্ধ" },
  { q: "বন্যার সময় দূষিত পানি পান করলে রোগ হতে পারে।", options: TF_OPTS, answer: "শুদ্ধ" },
  { q: "ভূমিকম্পের সময় লিফট ব্যবহার করা নিরাপদ।", options: TF_OPTS, answer: "অশুদ্ধ" },
  { q: "পুড়ে গেলে পোড়া স্থানে সাথে সাথে পানি ঢালতে হবে।", options: TF_OPTS, answer: "শুদ্ধ" },
  { q: "সাঁতার না জানলে পানিতে নামা উচিত নয়।", options: TF_OPTS, answer: "শুদ্ধ" },
];

export const C2_FILL = [
  { before: "", after: "একটি ভয়াবহ দুর্ঘটনা।", accept: ["অগ্নিকাণ্ড"] },
  { before: "রান্নার পর", after: "ভালোভাবে বন্ধ করা উচিত।", accept: ["চুলা"] },
  { before: "বন্যার সময় নিরাপদ", after: "আশ্রয় নিতে হয়।", accept: ["আশ্রয়কেন্দ্রে"] },
  { before: "", after: "হলে তাড়াহুড়া করে ঘর থেকে বের হওয়া উচিত নয়।", accept: ["ভূমিকম্প"] },
  { before: "জরুরি পরিস্থিতিতে ভয় না পেয়ে", after: "থাকা উচিত।", accept: ["শান্ত"] },
];
export const C2_WORDS = ["অগ্নিকাণ্ড", "চুলা", "আশ্রয়কেন্দ্রে", "ভূমিকম্প", "শান্ত"];

export const C2_MATCH = {
  left: [
    { id: "a1", label: "অগ্নিকাণ্ড", emoji: "🔥" },
    { id: "a2", label: "বন্যা", emoji: "🌊" },
    { id: "a3", label: "ভূমিকম্প", emoji: "🏚️" },
    { id: "a4", label: "জরুরি সেবা", emoji: "🚑" },
    { id: "a5", label: "বন্যার আশ্রয়", emoji: "⛺" },
  ],
  right: [
    { id: "b1", label: "ফায়ার সার্ভিস", emoji: "🚒" },
    { id: "b2", label: "পানিবাহিত রোগ", emoji: "🦠" },
    { id: "b3", label: "টেবিলের নিচে আশ্রয়", emoji: "🪑" },
    { id: "b4", label: "৯৯৯", emoji: "☎️" },
    { id: "b5", label: "আশ্রয়কেন্দ্র", emoji: "🏫" },
  ],
  answer: { a1: "b1", a2: "b2", a3: "b3", a4: "b4", a5: "b5" } as Record<string, string>,
};

export type PickQ = { q: string; need: number; options: { s: string; ok: boolean }[] };
export const C2_SHORT: PickQ[] = [
  {
    q: "(ক) আগুন লাগার দুটি কারণ বেছে নাও।",
    need: 2,
    options: [
      { s: "রান্নার পর চুলা ঠিকমতো বন্ধ না করলে আগুন লাগে।", ok: true },
      { s: "দিয়াশলাই বা আগুন নিয়ে খেলা করলে আগুন লাগে।", ok: true },
      { s: "বৈদ্যুতিক তারে ত্রুটি থাকলে আগুন লাগে।", ok: true },
      { s: "বৃষ্টি হলে আগুন লাগে।", ok: false },
      { s: "গাছ লাগালে আগুন লাগে।", ok: false },
    ],
  },
  {
    q: "(খ) ভূমিকম্পে কী ধরনের ক্ষয়ক্ষতি হতে পারে? দুটি বেছে নাও।",
    need: 2,
    options: [
      { s: "ঘরবাড়ি ভেঙে পড়তে পারে।", ok: true },
      { s: "মানুষ আহত হতে পারে।", ok: true },
      { s: "রাস্তাঘাট ফেটে যেতে পারে।", ok: true },
      { s: "ফসল বেশি হয়।", ok: false },
      { s: "নদীতে মাছ বেড়ে যায়।", ok: false },
    ],
  },
];

export const C2_DESC: (PickQ & { map?: string })[] = [
  {
    q: "(ক) একটি মাইন্ড ম্যাপের মাধ্যমে বন্যা মোকাবিলার জন্য তোমার প্রস্তুতিগুলো দেখাও।",
    map: "বন্যা মোকাবিলার প্রস্তুতি",
    need: 4,
    options: [
      { s: "শুকনো খাবার", ok: true },
      { s: "বিশুদ্ধ পানি", ok: true },
      { s: "প্রয়োজনীয় ওষুধ", ok: true },
      { s: "আশ্রয়কেন্দ্রে যাওয়া", ok: true },
      { s: "জরুরি নম্বর ৯৯৯", ok: true },
      { s: "টর্চলাইট", ok: true },
      { s: "খেলনা", ok: false },
      { s: "টেলিভিশন", ok: false },
    ],
  },
  {
    q: "(খ) ভূমিকম্প হলে আমাদের কী কী করা উচিত? তিনটি বাক্য বেছে নাও।",
    need: 3,
    options: [
      { s: "শান্ত থাকতে হবে।", ok: true },
      { s: "শক্ত টেবিল বা খাটের নিচে আশ্রয় নিতে হবে।", ok: true },
      { s: "কম্পন থামলে খোলা জায়গায় যেতে হবে।", ok: true },
      { s: "লিফট ব্যবহার করতে হবে।", ok: false },
      { s: "জানালার পাশে দাঁড়াতে হবে।", ok: false },
    ],
  },
];
