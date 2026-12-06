import { supabase } from "@/integrations/supabase/client";
import { validateTool, type Tool } from "./tool-schema";

export type ToolRow = { code: number; chapter_key: string; tool: Tool };

export async function fetchToolByCode(code: number): Promise<ToolRow | null> {
  const { data } = await supabase
    .from("chapter_tools")
    .select("code,chapter_key,data")
    .eq("code", code)
    .maybeSingle();
  if (!data) return null;
  const v = validateTool(data.data);
  return v.ok ? { code: data.code, chapter_key: data.chapter_key, tool: v.tool } : null;
}

/** chapter_key ("c/s/k") → tool code, for published tools. */
export async function fetchToolKeys(): Promise<Record<string, number>> {
  const { data } = await supabase
    .from("chapter_tools")
    .select("code,chapter_key")
    .eq("published", true);
  return Object.fromEntries(
    (data ?? [])
      .filter((r) => !r.chapter_key.startsWith("ca:") && !r.chapter_key.startsWith("ca-grade:"))
      .map((r) => [r.chapter_key, r.code]),
  );
}
