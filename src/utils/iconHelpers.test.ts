import { describe, expect, it } from "vitest";
import {
  ICON_CATEGORIES,
  getAllIcons,
  getCategoryCounts,
  getIconById,
  getIconImagePath,
  getIconsByCategory,
  normalizeIconPath,
  searchIcons,
  validateIconPath,
  type IconRecord,
} from "./iconHelpers";

const SAMPLE_ICONS: IconRecord[] = [
  {
    id: "animal_001",
    category: "animal",
    categoryNameBn: "প্রাণী",
    nameBn: "বাঘ",
    nameEn: "Tiger",
    fileName: "tiger.png",
    imagePath: "/allicon/animal_icons/tiger.png",
    folderName: "allicon",
    subFolderName: "animal_icons",
  },
  {
    id: "people_001",
    category: "people",
    categoryNameBn: "মানুষ ও পেশা",
    nameBn: "শিক্ষক",
    nameEn: "Teacher",
    fileName: "teacher.svg",
    imagePath: "/allicon/people_icons/teacher.svg",
    folderName: "allicon",
    subFolderName: "people_icons",
  },
];

describe("iconHelpers", () => {
  it("defines slide_background plus all 7 subfolder icon categories", () => {
    expect(ICON_CATEGORIES).toHaveLength(8);
    const folders = ICON_CATEGORIES.map((c) => c.subFolderName);
    expect(folders).toEqual([
      "",
      "slidetitle_icons",
      "animal_icons",
      "infographic_shapes",
      "people_icons",
      "pet_icons",
      "sequence_icons",
      "supply_chain_icons",
    ]);
  });

  it("loads all 169 CSV icon records cleanly with unique IDs, valid paths, and category counts", () => {
    const all = getAllIcons();
    expect(all).toHaveLength(169);
    const uniqueIds = new Set(all.map((i) => i.id));
    expect(uniqueIds.size).toBe(169);
    for (const icon of all) {
      expect(validateIconPath(icon.imagePath)).toBe(true);
      expect(icon.nameBn.length).toBeGreaterThan(0);
    }
    expect(getCategoryCounts(all)).toEqual({
      slide_background: 4,
      slidetitle: 13,
      animal: 16,
      infographic: 24,
      people: 40,
      pet: 24,
      sequence: 24,
      supply_chain: 24,
    });
  });

  it("normalizes and validates /allicon/ paths without /public prefix", () => {
    expect(normalizeIconPath("/public/allicon/animal_icons/tiger.png")).toBe(
      "/allicon/animal_icons/tiger.png",
    );
    expect(validateIconPath("/allicon/animal_icons/tiger.png")).toBe(true);
    expect(validateIconPath("/public/allicon/pet_icons/cat.webp")).toBe(true);
    expect(validateIconPath("/allicon/animal_icons/readme.txt")).toBe(false);
    expect(validateIconPath("/images/other.png")).toBe(false);
    expect(getIconImagePath(SAMPLE_ICONS[0])).toBe("/allicon/animal_icons/tiger.png");
  });

  it("supports lookup by id, category filter, Bangla/English search, and counts", () => {
    expect(getIconById("animal_001")?.nameBn).toBe("জিরাফ");
    expect(getIconById("animal_001", SAMPLE_ICONS)?.nameBn).toBe("বাঘ");
    expect(getIconsByCategory("people", SAMPLE_ICONS)).toHaveLength(1);
    expect(searchIcons("জিরাফ")).toHaveLength(1);
    expect(searchIcons("বাঘ", undefined, SAMPLE_ICONS)).toHaveLength(1);
    expect(searchIcons("teacher", "people", SAMPLE_ICONS)).toHaveLength(1);
    expect(searchIcons("tiger", "people", SAMPLE_ICONS)).toHaveLength(0);
    expect(getCategoryCounts(SAMPLE_ICONS)).toEqual({ animal: 1, people: 1 });
  });
});
