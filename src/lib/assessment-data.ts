export type SectionId = "guide" | "classroom" | "practical" | "test";

export const SECTIONS: { id: SectionId; title: string; marks: number; emoji: string }[] = [
  { id: "guide", title: "শিক্ষক সহায়িকার কাজ", marks: 10, emoji: "📘" },
  { id: "classroom", title: "শ্রেণিকক্ষ সহায়তা", marks: 5, emoji: "🏫" },
  { id: "practical", title: "বিষয়বস্তুর বোধগম্যতা ও ব্যবহারিক কাজ", marks: 5, emoji: "🎨" },
  { id: "test", title: "ক্লাস টেস্ট", marks: 30, emoji: "📝" },
];

export type ItemKind =
  "sort" | "match" | "explore" | "draw" | "mcq" | "fill" | "tf" | "match2" | "sentence" | "poster";

export const ITEMS: {
  id: number;
  section: SectionId;
  kind: ItemKind;
  title: string;
  instruction: string;
  marks: number;
  emoji: string;
  teacher?: boolean;
}[] = [
  {
    id: 1,
    section: "guide",
    kind: "sort",
    title: "আমার চারপাশের উপাদান চিনি",
    instruction: "ছবিতে চাপ দাও, তারপর সঠিক ঝুড়িতে চাপ দাও। প্রাকৃতিক আর সামাজিক উপাদান আলাদা করো।",
    marks: 5,
    emoji: "🧺",
  },
  {
    id: 2,
    section: "guide",
    kind: "match",
    title: "কী থেকে কী পাই?",
    instruction: "বাম পাশের একটি ছবিতে চাপ দাও, তারপর ডান পাশে তা থেকে যা পাই সেটিতে চাপ দাও।",
    marks: 5,
    emoji: "🐄",
  },
  {
    id: 3,
    section: "classroom",
    kind: "explore",
    title: "আমার বিদ্যালয়ের পরিবেশ",
    instruction: "বিদ্যালয়ের আঙিনার ছবিতে পরিবেশের উপাদানগুলো খুঁজে চাপ দাও। কমপক্ষে পাঁচটি খুঁজে বের করো।",
    marks: 5,
    emoji: "🔍",
    teacher: true,
  },
  {
    id: 4,
    section: "practical",
    kind: "draw",
    title: "আমার চারপাশ আঁকি",
    instruction: "তোমার বাড়ির চারপাশের ছবি বানাও। কমপক্ষে দুটি প্রাকৃতিক ও দুটি সামাজিক উপাদান রাখো।",
    marks: 5,
    emoji: "🖍️",
    teacher: true,
  },
  {
    id: 5,
    section: "test",
    kind: "mcq",
    title: "সঠিক উত্তর নির্বাচন",
    instruction: "প্রশ্নটি শোনো। সঠিক উত্তরের কার্ডে চাপ দাও, তারপর নিশ্চিত করো।",
    marks: 5,
    emoji: "✅",
  },
  {
    id: 6,
    section: "test",
    kind: "fill",
    title: "শূন্যস্থান পূরণ",
    instruction: "নিচের শব্দে চাপ দাও, তারপর ফাঁকা ঘরে চাপ দাও।",
    marks: 5,
    emoji: "🧩",
  },
  {
    id: 7,
    section: "test",
    kind: "tf",
    title: "শুদ্ধ না অশুদ্ধ?",
    instruction: "বাক্যটি শোনো। ঠিক হলে শুদ্ধ, ভুল হলে অশুদ্ধ চাপ দাও।",
    marks: 5,
    emoji: "⚖️",
  },
  {
    id: 8,
    section: "test",
    kind: "match2",
    title: "মিলকরণ",
    instruction: "বাম পাশের কথার সাথে ডান পাশের মিল খুঁজে চাপ দাও।",
    marks: 5,
    emoji: "🔗",
  },
  {
    id: 9,
    section: "test",
    kind: "sentence",
    title: "সংক্ষিপ্ত উত্তর",
    instruction: "সঠিক চারটি বাক্য বেছে নাও। প্রতিটি বাক্য শুনতে স্পিকারে চাপ দাও।",
    marks: 5,
    emoji: "💬",
  },
  {
    id: 10,
    section: "test",
    kind: "poster",
    title: "ব্যবহারিক কাজ",
    instruction: "যেকোনো একটি কাজ বেছে নাও: পোস্টার বানাও অথবা পরিবেশ নিয়ে বাক্য বেছে নাও।",
    marks: 5,
    emoji: "🖼️",
    teacher: true,
  },
];

export const SORT_ITEMS = [
  { id: "tree", label: "গাছপালা", emoji: "🌳", group: "n" },
  { id: "animal", label: "পশুপাখি", emoji: "🐦", group: "n" },
  { id: "soil", label: "মাটি", emoji: "🟫", group: "n" },
  { id: "water", label: "পানি", emoji: "💧", group: "n" },
  { id: "sun", label: "সূর্য", emoji: "☀️", group: "n" },
  { id: "house", label: "বাড়িঘর", emoji: "🏠", group: "s" },
  { id: "road", label: "রাস্তা", emoji: "🛣️", group: "s" },
  { id: "school", label: "বিদ্যালয়", emoji: "🏫", group: "s" },
  { id: "shop", label: "দোকান", emoji: "🏪", group: "s" },
  { id: "field", label: "খেলার মাঠ", emoji: "⚽", group: "s" },
];

export const MATCH_A = {
  left: [
    { id: "a1", label: "গাছ", emoji: "🌳" },
    { id: "a2", label: "গাভী", emoji: "🐄" },
    { id: "a3", label: "নদী", emoji: "🏞️" },
    { id: "a4", label: "চেয়ার", emoji: "🪑" },
    { id: "a5", label: "মুরগি", emoji: "🐔" },
  ],
  right: [
    { id: "b1", label: "কাঠ", emoji: "🪵" },
    { id: "b2", label: "দুধ", emoji: "🥛" },
    { id: "b3", label: "মাছ", emoji: "🐟" },
    { id: "b4", label: "আসবাবপত্র", emoji: "🛋️" },
    { id: "b5", label: "ডিম", emoji: "🥚" },
  ],
  answer: { a1: "b1", a2: "b2", a3: "b3", a4: "b4", a5: "b5" } as Record<string, string>,
};

export const MATCH_B = {
  left: [
    { id: "l1", label: "প্রাকৃতিক উপাদান", emoji: "🌿" },
    { id: "l2", label: "সামাজিক উপাদান", emoji: "🏘️" },
    { id: "l3", label: "পরিবেশ পরিষ্কার রাখা", emoji: "🧹" },
    { id: "l4", label: "গাছপালা", emoji: "🌳" },
    { id: "l5", label: "মানুষ", emoji: "🧑‍🤝‍🧑" },
  ],
  right: [
    { id: "r1", label: "সূর্য, নদী", emoji: "☀️" },
    { id: "r2", label: "চেয়ার, টেবিল", emoji: "🪑" },
    { id: "r3", label: "রোগমুক্ত থাকা", emoji: "💪" },
    { id: "r4", label: "অক্সিজেন দেয়", emoji: "🍃" },
    { id: "r5", label: "সামাজিক জীব", emoji: "🤝" },
  ],
  answer: { l1: "r1", l2: "r2", l3: "r3", l4: "r4", l5: "r5" } as Record<string, string>,
};

export const EXPLORE = [
  { id: "field", label: "খেলার মাঠ", emoji: "⚽", x: 22, y: 72 },
  { id: "tree", label: "গাছপালা", emoji: "🌳", x: 10, y: 35 },
  { id: "pot", label: "ফুলের টব", emoji: "🪴", x: 55, y: 62 },
  { id: "tap", label: "পানির কল", emoji: "🚰", x: 80, y: 58 },
  { id: "bench", label: "বসার বেঞ্চ", emoji: "🪑", x: 40, y: 50 },
  { id: "bird", label: "পাখি", emoji: "🐦", x: 70, y: 14 },
  { id: "cat", label: "বিড়াল", emoji: "🐈", x: 88, y: 80 },
];

export const MCQ = [
  {
    q: "কোনটি প্রাকৃতিক পরিবেশের উপাদান?",
    options: [
      ["চেয়ার", "🪑"],
      ["বই", "📕"],
      ["গাছ", "🌳"],
      ["রাস্তা", "🛣️"],
    ],
    answer: "গাছ",
  },
  {
    q: "কোনটি সামাজিক পরিবেশের উপাদান?",
    options: [
      ["নদী", "🏞️"],
      ["পাহাড়", "⛰️"],
      ["বিদ্যালয়", "🏫"],
      ["পাখি", "🐦"],
    ],
    answer: "বিদ্যালয়",
  },
  {
    q: "আমাদের চারপাশে যা কিছু আছে, তাই নিয়ে আমাদের কী?",
    options: [
      ["পরিবার", "👨‍👩‍👧"],
      ["সমাজ", "🏘️"],
      ["পরিবেশ", "🌏"],
      ["দেশ", "🇧🇩"],
    ],
    answer: "পরিবেশ",
  },
  {
    q: "গাছপালা আমাদের কী দেয়?",
    options: [
      ["মাছ", "🐟"],
      ["ডিম", "🥚"],
      ["অক্সিজেন", "🍃"],
      ["লবণ", "🧂"],
    ],
    answer: "অক্সিজেন",
  },
  {
    q: "মানুষের তৈরি জিনিস কোনটি?",
    options: [
      ["সূর্য", "☀️"],
      ["মাটি", "🟫"],
      ["রাস্তা", "🛣️"],
      ["নদী", "🏞️"],
    ],
    answer: "রাস্তা",
  },
] as { q: string; options: [string, string][]; answer: string }[];

export const FILL = [
  { before: "আমাদের চারপাশের সবকিছু নিয়েই আমাদের", after: "।", accept: ["পরিবেশ"] },
  { before: "মানুষের তৈরি উপাদান নিয়ে", after: "পরিবেশ গঠিত হয়।", accept: ["সামাজিক"] },
  { before: "প্রকৃতির উপাদান নিয়ে", after: "পরিবেশ গঠিত হয়।", accept: ["প্রাকৃতিক"] },
  { before: "", after: "ছাড়া কোনো প্রাণী বাঁচতে পারে না।", accept: ["পানি", "বায়ু"] },
  { before: "পরিবেশ", after: "রাখা আমাদের সকলের দায়িত্ব।", accept: ["পরিষ্কার"] },
];
export const WORD_BANK = ["পরিবেশ", "সামাজিক", "প্রাকৃতিক", "পানি", "বায়ু", "পরিষ্কার"];

export const TF = [
  { s: "গাড়ি প্রাকৃতিক পরিবেশের একটি উপাদান।", a: "অশুদ্ধ" },
  { s: "আমরা সামাজিক জীব, মিলেমিশে বসবাস করি।", a: "শুদ্ধ" },
  { s: "যেখানে-সেখানে ময়লা ফেললে পরিবেশ পরিচ্ছন্ন থাকে।", a: "অশুদ্ধ" },
  { s: "নদী থেকে আমরা মাছ পাই।", a: "শুদ্ধ" },
  { s: "পরিবেশ সংরক্ষণে আমাদের কোনো করণীয় নেই।", a: "অশুদ্ধ" },
];

export const SENTENCE_QS = [
  {
    q: "প্রাকৃতিক পরিবেশের চারটি উপাদানের নাম নির্বাচন করো।",
    options: ["গাছপালা", "নদী", "মাটি", "সূর্য", "বিদ্যালয়", "রাস্তা"].map(
      (w) => `${w} প্রাকৃতিক পরিবেশের উপাদান।`,
    ),
    correctCount: 4,
  },
  {
    q: "সামাজিক পরিবেশের চারটি উপাদানের নাম নির্বাচন করো।",
    options: ["বাড়িঘর", "রাস্তা", "বিদ্যালয়", "খেলার মাঠ", "নদী", "সূর্য"].map(
      (w) => `${w} সামাজিক পরিবেশের উপাদান।`,
    ),
    correctCount: 4,
  },
];

export const STICKERS_DRAW = [
  { e: "🏠", l: "বাড়ি", g: "s" },
  { e: "🌳", l: "গাছ", g: "n" },
  { e: "☀️", l: "সূর্য", g: "n" },
  { e: "🌊", l: "নদী", g: "n" },
  { e: "🌼", l: "ফুল", g: "n" },
  { e: "🛣️", l: "রাস্তা", g: "s" },
  { e: "🏫", l: "বিদ্যালয়", g: "s" },
  { e: "⚽", l: "খেলার মাঠ", g: "s" },
  { e: "🐄", l: "গরু", g: "n" },
  { e: "🐦", l: "পাখি", g: "n" },
  { e: "☁️", l: "মেঘ", g: "n" },
];
export const STICKERS_POSTER = [
  { e: "🌳", l: "গাছ", g: "n" },
  { e: "🗑️", l: "ডাস্টবিন", g: "s" },
  { e: "🛣️", l: "পরিষ্কার রাস্তা", g: "s" },
  { e: "🌷", l: "ফুল", g: "n" },
  { e: "💧", l: "পানি", g: "n" },
  { e: "🧹", l: "ঝাড়ু", g: "s" },
  { e: "👧", l: "মেয়ে", g: "s" },
  { e: "👦", l: "ছেলে", g: "s" },
  { e: "☀️", l: "সূর্য", g: "n" },
];
export const SLOGANS = [
  "নির্দিষ্ট স্থানে ময়লা ফেলি, সুন্দর পরিবেশ গড়ি।",
  "গাছ লাগাই, পরিবেশ বাঁচাই।",
  "পরিষ্কার পরিবেশ, সুস্থ জীবন।",
];

export const CONCEPT_OPTIONS = [
  { s: "আমাদের চারপাশে যা কিছু আছে তা নিয়েই আমাদের পরিবেশ।", ok: true },
  { s: "শুধু আমাদের বাড়িই হলো পরিবেশ।", ok: false },
  { s: "গাছপালা প্রাকৃতিক পরিবেশের উদাহরণ।", ok: true },
  { s: "নদী প্রাকৃতিক পরিবেশের উদাহরণ।", ok: true },
  { s: "বাড়িঘর সামাজিক পরিবেশের উদাহরণ।", ok: true },
  { s: "বিদ্যালয় সামাজিক পরিবেশের উদাহরণ।", ok: true },
  { s: "সূর্য সামাজিক পরিবেশের উদাহরণ।", ok: false },
];

export const FEEDBACK_GOOD = ["বাহ! খুব সুন্দর!", "চমৎকার! তুমি পারছ!", "তুমি অনেক কিছু শিখেছ!"];
export const FEEDBACK_TRY = "আরেকবার চেষ্টা করো বন্ধু!";

export const toBn = (n: number | string) => String(n).replace(/\d/g, (d) => "০১২৩৪৫৬৭৮৯"[+d]!);

export function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j]!, a[i]!];
  }
  return a;
}
