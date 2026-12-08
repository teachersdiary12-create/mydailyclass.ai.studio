// Period list per chapter, generated from ALL_SUBJECT.csv. Keyed by chapter key "class/subject/chapter".
export type Period = {
  label: string;
  title: string;
  tb: string;
  tg: string;
  outcomes?: string;
  materials?: string;
  methods?: string;
  steps?: string[];
};
let cache: Record<string, unknown[][]> | null = null;
export async function loadPeriods(key: string): Promise<Period[]> {
  cache ??= (await import("./periods-data.json")).default as Record<string, unknown[][]>;
  const list = cache[key] ?? [];
  return list.map((item) => {
    if (Array.isArray(item) && item.length >= 9) {
      const [label, title, tb, tg, outcomes, materials, methods, stepsJson] = item;
      let steps: string[] = [];
      try {
        steps =
          typeof stepsJson === "string"
            ? (JSON.parse(stepsJson) as string[])
            : Array.isArray(stepsJson)
              ? (stepsJson as string[])
              : [];
      } catch {
        steps = [];
      }
      return {
        label: String(label || ""),
        title: String(title || ""),
        tb: String(tb || ""),
        tg: String(tg || ""),
        outcomes: String(outcomes || ""),
        materials: String(materials || ""),
        methods: String(methods || ""),
        steps,
      };
    }
    const [label, title, tb, tg] = item as [string, string, string, string];
    return {
      label: label || "",
      title: title || "",
      tb: tb || "",
      tg: tg || "",
    };
  });
}
