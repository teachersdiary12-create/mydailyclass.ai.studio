import rawIcons from "@/data/icons.json";

export type IconCategoryId =
  | "slide_background"
  | "slidetitle"
  | "animal"
  | "infographic"
  | "people"
  | "pet"
  | "sequence"
  | "supply_chain"
  | (string & {});

export type IconCategoryMeta = {
  id: string;
  nameBn: string;
  nameEn: string;
  subFolderName: string;
  folderPath: string;
  emoji: string;
};

export type IconRecord = {
  serial?: number | undefined;
  id: string;
  category: string;
  categoryNameBn: string;
  nameBn: string;
  nameEn: string;
  fileName: string;
  imagePath: string;
  folderName: string;
  subFolderName: string;
};

export const ICON_CATEGORIES: IconCategoryMeta[] = [
  {
    id: "slide_background",
    nameBn: "স্লাইড ব্যাকগ্রাউন্ড",
    nameEn: "Slide Background",
    subFolderName: "",
    folderPath: "/allicon",
    emoji: "🖼️",
  },
  {
    id: "slidetitle",
    nameBn: "স্লাইড শিরোনাম",
    nameEn: "Slide Title Icons",
    subFolderName: "slidetitle_icons",
    folderPath: "/allicon/slidetitle_icons",
    emoji: "🎞️",
  },
  {
    id: "animal",
    nameBn: "প্রাণী",
    nameEn: "Animal Icons",
    subFolderName: "animal_icons",
    folderPath: "/allicon/animal_icons",
    emoji: "🦁",
  },
  {
    id: "infographic",
    nameBn: "ইনফোগ্রাফিক ও আকৃতি",
    nameEn: "Infographic Shapes",
    subFolderName: "infographic_shapes",
    folderPath: "/allicon/infographic_shapes",
    emoji: "🔷",
  },
  {
    id: "people",
    nameBn: "মানুষ ও পেশা",
    nameEn: "People Icons",
    subFolderName: "people_icons",
    folderPath: "/allicon/people_icons",
    emoji: "👩‍🏫",
  },
  {
    id: "pet",
    nameBn: "পোষা প্রাণী",
    nameEn: "Pet Icons",
    subFolderName: "pet_icons",
    folderPath: "/allicon/pet_icons",
    emoji: "🐱",
  },
  {
    id: "sequence",
    nameBn: "ধাপ ও ক্রম",
    nameEn: "Sequence Icons",
    subFolderName: "sequence_icons",
    folderPath: "/allicon/sequence_icons",
    emoji: "🔢",
  },
  {
    id: "supply_chain",
    nameBn: "সরবরাহ শৃঙ্খল",
    nameEn: "Supply Chain Icons",
    subFolderName: "supply_chain_icons",
    folderPath: "/allicon/supply_chain_icons",
    emoji: "🚚",
  },
];

const VALID_EXTENSIONS = /\.(png|jpe?g|svg|webp|gif)$/i;
const SAFE_EXTERNAL = /^(https?:\/\/|data:image\/)/i;

function toIconRecord(item: unknown): IconRecord | null {
  if (!item || typeof item !== "object" || Array.isArray(item)) return null;
  const obj = item as Record<string, unknown>;
  const id = typeof obj["id"] === "string" ? obj["id"].trim() : "";
  const category = typeof obj["category"] === "string" ? obj["category"].trim() : "";
  const imagePath = typeof obj["imagePath"] === "string" ? obj["imagePath"].trim() : "";
  if (!id || !category || !imagePath) return null;

  const serialNum = Number(obj["serial"]);
  return {
    ...(Number.isFinite(serialNum) && serialNum > 0 ? { serial: serialNum } : {}),
    id,
    category,
    categoryNameBn:
      typeof obj["categoryNameBn"] === "string" ? obj["categoryNameBn"].trim() : category,
    nameBn: typeof obj["nameBn"] === "string" ? obj["nameBn"].trim() : "",
    nameEn: typeof obj["nameEn"] === "string" ? obj["nameEn"].trim() : "",
    fileName: typeof obj["fileName"] === "string" ? obj["fileName"].trim() : "",
    imagePath: normalizeIconPath(imagePath),
    folderName: typeof obj["folderName"] === "string" ? obj["folderName"].trim() : "allicon",
    subFolderName: typeof obj["subFolderName"] === "string" ? obj["subFolderName"].trim() : "",
  };
}

export function normalizeIconPath(rawPath: string): string {
  const trimmed = rawPath.trim();
  if (!trimmed) return "";
  if (SAFE_EXTERNAL.test(trimmed)) return trimmed;

  let normalized = trimmed.replace(/\\/g, "/");
  if (normalized.startsWith("/public/")) {
    normalized = normalized.slice("/public".length);
  } else if (normalized.startsWith("public/")) {
    normalized = normalized.slice("public".length);
  }
  if (!normalized.startsWith("/")) {
    normalized = `/${normalized}`;
  }
  return normalized.replace(/\/{2,}/g, "/");
}

export function validateIconPath(rawPath: string): boolean {
  if (!rawPath || typeof rawPath !== "string") return false;
  const normalized = normalizeIconPath(rawPath);
  if (!normalized.startsWith("/allicon/")) return false;
  if (normalized.includes("..")) return false;
  return VALID_EXTENSIONS.test(normalized);
}

export function getIconImagePath(iconOrPath: IconRecord | string | null | undefined): string {
  if (!iconOrPath) return "";
  const raw = typeof iconOrPath === "string" ? iconOrPath : iconOrPath.imagePath;
  const normalized = normalizeIconPath(raw);
  if (!normalized) return "";
  if (SAFE_EXTERNAL.test(normalized)) return normalized;

  const safePath = normalized.replace(/ /g, "%20");
  const base = (import.meta.env.BASE_URL || "/").replace(/\/+$/, "");
  if (!base) return safePath;
  return `${base}${safePath}`;
}

export function getAllIcons(): IconRecord[] {
  const source: unknown[] = Array.isArray(rawIcons)
    ? rawIcons
    : rawIcons &&
        typeof rawIcons === "object" &&
        Array.isArray((rawIcons as { icons?: unknown[] }).icons)
      ? (rawIcons as { icons: unknown[] }).icons
      : [];
  const seen = new Set<string>();
  const list: IconRecord[] = [];
  for (const item of source) {
    const rec = toIconRecord(item);
    if (!rec || seen.has(rec.id)) continue;
    seen.add(rec.id);
    list.push(rec);
  }
  return list;
}

export function getIconById(
  id: string,
  list: IconRecord[] = getAllIcons(),
): IconRecord | undefined {
  const target = id.trim();
  if (!target) return undefined;
  return list.find((icon) => icon.id === target);
}

export function getIconsByCategory(
  category: string,
  list: IconRecord[] = getAllIcons(),
): IconRecord[] {
  const target = category.trim().toLowerCase();
  if (!target || target === "all") return list;
  return list.filter((icon) => icon.category.toLowerCase() === target);
}

export function searchIcons(
  query: string,
  category?: string,
  list: IconRecord[] = getAllIcons(),
): IconRecord[] {
  const baseList = category ? getIconsByCategory(category, list) : list;
  const q = query.trim().toLowerCase();
  if (!q) return baseList;
  return baseList.filter(
    (icon) =>
      icon.nameBn.toLowerCase().includes(q) ||
      icon.nameEn.toLowerCase().includes(q) ||
      icon.categoryNameBn.toLowerCase().includes(q) ||
      icon.id.toLowerCase().includes(q) ||
      icon.fileName.toLowerCase().includes(q),
  );
}

export function getCategoryCounts(list: IconRecord[] = getAllIcons()): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const icon of list) {
    counts[icon.category] = (counts[icon.category] ?? 0) + 1;
  }
  return counts;
}
