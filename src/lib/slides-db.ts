import { supabase } from "@/integrations/supabase/client";
import { tryParseDeckFromSlideUrl, type LessonSlideDeck } from "./slide-schema";

export type LessonSlideRecord = {
  id: string;
  chapter_key: string;
  period_index: number;
  slide_url: string;
  published: boolean;
  created_at: string;
  deck: LessonSlideDeck | null;
};

function hydrate(row: {
  id: string;
  chapter_key: string;
  period_index: number;
  slide_url: string;
  published: boolean;
  created_at: string;
}): LessonSlideRecord {
  return {
    ...row,
    deck: tryParseDeckFromSlideUrl(row.slide_url),
  };
}

export async function fetchChapterSlides(
  chapterKey: string,
): Promise<Record<number, LessonSlideRecord>> {
  const { data } = await supabase
    .from("lesson_slides")
    .select("id,chapter_key,period_index,slide_url,published,created_at")
    .eq("chapter_key", chapterKey)
    .order("period_index");

  const map: Record<number, LessonSlideRecord> = {};
  for (const row of data ?? []) {
    map[row.period_index] = hydrate(row);
  }
  return map;
}

export async function fetchPeriodSlide(
  chapterKey: string,
  periodIndex: number,
): Promise<LessonSlideRecord | null> {
  const { data } = await supabase
    .from("lesson_slides")
    .select("id,chapter_key,period_index,slide_url,published,created_at")
    .eq("chapter_key", chapterKey)
    .eq("period_index", periodIndex)
    .maybeSingle();

  return data ? hydrate(data) : null;
}

export async function fetchAllSlideRows(): Promise<LessonSlideRecord[]> {
  const { data } = await supabase
    .from("lesson_slides")
    .select("id,chapter_key,period_index,slide_url,published,created_at")
    .order("created_at", { ascending: false });

  return (data ?? []).map(hydrate);
}

/** Returns chapter_key -> sorted list of period indices with published slides. */
export async function fetchPublishedSlideIndexMap(): Promise<Record<string, number[]>> {
  const { data } = await supabase
    .from("lesson_slides")
    .select("chapter_key,period_index")
    .eq("published", true);

  const map: Record<string, number[]> = {};
  for (const row of data ?? []) {
    const list = map[row.chapter_key] ?? [];
    if (!list.includes(row.period_index)) {
      list.push(row.period_index);
    }
    map[row.chapter_key] = list;
  }
  return map;
}

export async function savePeriodSlide(params: {
  chapterKey: string;
  periodIndex: number;
  deck: LessonSlideDeck;
  published: boolean;
  uploadedBy: string | null;
}): Promise<{ error: string | null }> {
  const { error } = await supabase.from("lesson_slides").upsert(
    {
      chapter_key: params.chapterKey,
      period_index: params.periodIndex,
      slide_url: JSON.stringify(params.deck),
      published: params.published,
      uploaded_by: params.uploadedBy,
    },
    { onConflict: "chapter_key,period_index" },
  );
  return { error: error ? error.message : null };
}

export async function toggleSlidePublished(id: string, published: boolean): Promise<void> {
  await supabase.from("lesson_slides").update({ published }).eq("id", id);
}

export async function deleteSlideRow(id: string): Promise<void> {
  await supabase.from("lesson_slides").delete().eq("id", id);
}
