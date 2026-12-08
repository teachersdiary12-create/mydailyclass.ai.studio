import { useEffect, useState, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";

export type ItemResult = {
  score: number | null; // null = waiting for teacher
  max: number;
  pending: boolean;
  response: unknown;
  at: string;
};
export type Progress = Record<number, ItemResult>;

const KEY = "ca-class1-ch1-progress";
const EVT = "ca-progress";

function readLocal(): Progress {
  if (typeof window === "undefined") return {};
  try {
    return JSON.parse(localStorage.getItem(KEY) || "{}");
  } catch {
    return {};
  }
}

async function currentUserId() {
  const { data } = await supabase.auth.getSession();
  return data.session?.user.id ?? null;
}

export async function readProgress(): Promise<Progress> {
  const uid = await currentUserId();
  if (!uid) return readLocal();
  const { data } = await supabase.from("results").select("*").eq("student_id", uid);
  const p: Progress = {};
  for (const r of data ?? []) {
    p[r.item_id] = {
      score: r.score === null ? null : Number(r.score),
      max: Number(r.max),
      pending: r.pending,
      response: r.response,
      at: r.created_at,
    };
  }
  return p;
}

export async function saveResult(id: number, r: Omit<ItemResult, "at">) {
  const score = r.score === null ? null : Math.min(r.score, r.max);
  const uid = await currentUserId();
  if (uid) {
    // unique(student_id,item_id) prevents duplicate submissions
    await supabase
      .from("results")
      .insert({
        student_id: uid,
        item_id: id,
        score,
        max: r.max,
        pending: r.pending,
        response: r.response as never,
      });
  } else {
    const p = readLocal();
    if (p[id]) return;
    p[id] = { ...r, score, at: new Date().toISOString() };
    localStorage.setItem(KEY, JSON.stringify(p));
  }
  window.dispatchEvent(new Event(EVT));
}

export async function resetProgress() {
  const uid = await currentUserId();
  if (!uid) localStorage.removeItem(KEY);
  window.dispatchEvent(new Event(EVT));
}

export function useProgress() {
  const [p, setP] = useState<Progress>({});
  const sync = useCallback(() => {
    readProgress().then(setP);
  }, []);
  useEffect(() => {
    sync();
    window.addEventListener(EVT, sync);
    return () => window.removeEventListener(EVT, sync);
  }, [sync]);
  return p;
}

export function starsFor(r?: ItemResult) {
  if (!r) return 0;
  if (r.pending || r.score === null) return 1;
  const ratio = r.score / r.max;
  return ratio >= 0.8 ? 3 : ratio >= 0.4 ? 2 : 1;
}
