// Period list per chapter, generated from ALL_SUBJECT.csv. Keyed by chapter key "class/subject/chapter".
export type Period = { label: string; title: string; tb: string; tg: string };
let cache: Record<string, string[][]> | null = null;
export async function loadPeriods(key: string): Promise<Period[]> {
  cache ??= (await import("./periods-data.json")).default as Record<string, string[][]>;
  return (cache[key] ?? []).map(([label, title, tb, tg]) => ({ label: label!, title: title!, tb: tb ?? "", tg: tg ?? "" }));
}
