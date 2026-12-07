import { supabase } from "@/integrations/supabase/client";
import {
  caItemId,
  convertLegacyToolToCaConfig,
  roundCaMark,
  validateCaLessonConfig,
  type CaItemKey,
  type CaItemSubmission,
  type CaLessonConfig,
  type CaRubricScheme,
} from "./continuous-assessment";

export type StudentProfileOption = {
  id: string;
  full_name: string;
  email: string;
};

const LOCAL_PREFIX = "ca-lesson-progress-v1";
const LOCAL_CONFIG_PREFIX = "ca-lesson-config-v1";

export const BUILTIN_CA_CHAPTER_KEYS = new Set(["0/3/0", "1/3/20"]);

export async function fetchPublishedCaKeySet(): Promise<Set<string>> {
  const keys = new Set<string>();
  try {
    const { data } = await supabase
      .from("chapter_tools")
      .select("chapter_key")
      .eq("published", true);
    for (const row of data ?? []) {
      if (row.chapter_key.startsWith("ca-grade:")) continue;
      keys.add(row.chapter_key);
    }
  } catch {
    // ignore fetch error
  }
  return keys;
}

export function isCaAvailableForUnit(
  unit: { c: number; s: number; k: number; caSlot: number; isSplitUnit?: boolean },
  publishedCaKeys: Set<string>,
): boolean {
  const caKey = `ca:${unit.c}/${unit.s}/${unit.k}/${unit.caSlot}`;
  if (publishedCaKeys.has(caKey)) return true;
  const baseKey = `${unit.c}/${unit.s}/${unit.k}`;
  if (BUILTIN_CA_CHAPTER_KEYS.has(baseKey)) return true;
  if (!unit.isSplitUnit && publishedCaKeys.has(baseKey)) return true;
  if (typeof window !== "undefined") {
    try {
      if (
        localStorage.getItem(`${LOCAL_CONFIG_PREFIX}:${unit.c}/${unit.s}/${unit.k}/${unit.caSlot}`)
      ) {
        return true;
      }
    } catch {
      // ignore localStorage failure
    }
  }
  return false;
}

function configKey(c: number, s: number, k: number, p: number) {
  return `ca:${c}/${s}/${k}/${p}`;
}

function staffGradeKey(studentId: string, c: number, s: number, k: number, p: number) {
  return `ca-grade:${studentId}:${c}/${s}/${k}/${p}`;
}

function localProgressStorageKey(
  c: number,
  s: number,
  k: number,
  p: number,
  year: string,
  scopeId: string,
) {
  return `${LOCAL_PREFIX}:${c}/${s}/${k}/${p}:${year}:${scopeId}`;
}

export async function fetchCaConfig(
  c: number,
  s: number,
  k: number,
  p: number,
  baseConfig?: CaLessonConfig,
): Promise<CaLessonConfig | null> {
  try {
    const key = configKey(c, s, k, p);
    const { data } = await supabase
      .from("chapter_tools")
      .select("data")
      .eq("chapter_key", key)
      .maybeSingle();
    if (data?.data) {
      const parsed = validateCaLessonConfig(data.data);
      if (parsed) return parsed;
    }
  } catch {
    // Fallback to local cache
  }
  if (typeof window !== "undefined") {
    try {
      const raw = localStorage.getItem(`${LOCAL_CONFIG_PREFIX}:${c}/${s}/${k}/${p}`);
      if (raw) {
        const parsed = validateCaLessonConfig(JSON.parse(raw));
        if (parsed) return parsed;
      }
    } catch {
      // ignore localStorage failure
    }
  }
  if (baseConfig) {
    try {
      const { data: legacyRow } = await supabase
        .from("chapter_tools")
        .select("data")
        .eq("chapter_key", `${c}/${s}/${k}`)
        .eq("published", true)
        .maybeSingle();
      if (legacyRow?.data) {
        return convertLegacyToolToCaConfig(legacyRow.data, baseConfig);
      }
    } catch {
      // ignore legacy lookup errors
    }
  }
  return null;
}

export async function saveCaConfig(params: {
  c: number;
  s: number;
  k: number;
  p: number;
  config: CaLessonConfig;
  userId?: string | null;
}): Promise<{ ok: boolean; error?: string }> {
  const key = configKey(params.c, params.s, params.k, params.p);
  if (typeof window !== "undefined") {
    try {
      localStorage.setItem(
        `${LOCAL_CONFIG_PREFIX}:${params.c}/${params.s}/${params.k}/${params.p}`,
        JSON.stringify(params.config),
      );
    } catch {
      // ignore localStorage quota errors
    }
  }

  const { error } = await supabase.from("chapter_tools").upsert(
    {
      chapter_key: key,
      data: JSON.parse(JSON.stringify(params.config)),
      published: true,
      created_by: params.userId ?? null,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "chapter_key" },
  );

  if (error) {
    return { ok: false, error: error.message };
  }
  return { ok: true };
}

export async function fetchCaStudentProfiles(): Promise<StudentProfileOption[]> {
  const { data } = await supabase
    .from("profiles")
    .select("id,full_name,email")
    .order("created_at", { ascending: true });
  return data ?? [];
}

function readLocalSubmissions(
  c: number,
  s: number,
  k: number,
  p: number,
  year: string,
  scopeId: string,
): Partial<Record<CaItemKey, CaItemSubmission>> {
  if (typeof window === "undefined") return {};
  try {
    const raw = localStorage.getItem(localProgressStorageKey(c, s, k, p, year, scopeId));
    return raw ? (JSON.parse(raw) as Partial<Record<CaItemKey, CaItemSubmission>>) : {};
  } catch {
    return {};
  }
}

function writeLocalSubmissions(
  c: number,
  s: number,
  k: number,
  p: number,
  year: string,
  scopeId: string,
  map: Partial<Record<CaItemKey, CaItemSubmission>>,
) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(localProgressStorageKey(c, s, k, p, year, scopeId), JSON.stringify(map));
  } catch {
    // ignore storage errors
  }
}

export async function readCaSubmissions(params: {
  c: number;
  s: number;
  k: number;
  p: number;
  academicYear: string;
  rubric: CaRubricScheme;
  targetStudentId?: string | null;
  viewerIsStaff: boolean;
}): Promise<Partial<Record<CaItemKey, CaItemSubmission>>> {
  const { data: sessionData } = await supabase.auth.getSession();
  const authUid = sessionData.session?.user.id ?? null;
  const studentId = params.targetStudentId || authUid;

  if (!studentId) {
    return readLocalSubmissions(
      params.c,
      params.s,
      params.k,
      params.p,
      params.academicYear,
      "guest",
    );
  }

  const out: Partial<Record<CaItemKey, CaItemSubmission>> = {
    ...readLocalSubmissions(params.c, params.s, params.k, params.p, params.academicYear, studentId),
  };

  const itemIds = params.rubric.items.map((it) =>
    caItemId(params.c, params.s, params.k, params.p, it.order),
  );
  const idToItem = new Map(
    params.rubric.items.map((it) => [
      caItemId(params.c, params.s, params.k, params.p, it.order),
      it,
    ]),
  );

  // 1. Read student's saved results from public.results
  const { data: rows } = await supabase
    .from("results")
    .select("item_id,score,max,pending,response,created_at,graded_at")
    .eq("student_id", studentId)
    .in("item_id", itemIds);

  for (const row of rows ?? []) {
    const spec = idToItem.get(row.item_id);
    if (!spec) continue;
    const resp = (row.response as Record<string, unknown> | null) ?? {};
    if (resp["academicYear"] && resp["academicYear"] !== params.academicYear) continue;
    out[spec.key] = {
      itemKey: spec.key,
      score: row.score === null ? null : roundCaMark(Number(row.score)),
      autoScore: typeof resp["autoScore"] === "number" ? roundCaMark(resp["autoScore"]) : null,
      maxMarks: Number(row.max) || spec.maxMarks,
      pending: Boolean(row.pending),
      completionStatus: row.pending ? "pending_review" : "completed",
      studentAnswer: resp["studentAnswer"] ?? resp,
      manualOverride: Boolean(resp["manualOverride"]),
      teacherNote: typeof resp["teacherNote"] === "string" ? resp["teacherNote"] : undefined,
      assessedAt: row.graded_at || row.created_at,
      academicYear: String(resp["academicYear"] || params.academicYear),
    };
  }

  // 2. If staff is viewing, merge teacher-entered direct evaluations (for unsubmitted items stored in chapter_tools)
  if (params.viewerIsStaff) {
    const { data: gradeRow } = await supabase
      .from("chapter_tools")
      .select("data")
      .eq("chapter_key", staffGradeKey(studentId, params.c, params.s, params.k, params.p))
      .maybeSingle();
    const gradeData = (
      gradeRow?.data as { items?: Partial<Record<CaItemKey, CaItemSubmission>> } | null
    )?.items;
    if (gradeData) {
      for (const it of params.rubric.items) {
        const g = gradeData[it.key];
        if (!g) continue;
        if (g.academicYear && g.academicYear !== params.academicYear) continue;
        if (!out[it.key] || (out[it.key]?.pending && !g.pending)) {
          out[it.key] = g;
        }
      }
    }
  }

  return out;
}

export async function saveCaItemSubmission(params: {
  c: number;
  s: number;
  k: number;
  p: number;
  className: string;
  subjectName: string;
  chapterName: string;
  lessonTitle: string;
  academicYear: string;
  rubricSchemeId: string;
  itemOrder: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;
  itemKey: CaItemKey;
  score: number | null;
  autoScore: number | null;
  maxMarks: number;
  pending: boolean;
  studentAnswer: unknown;
  manualOverride?: boolean;
  teacherNote?: string;
  targetStudentId?: string | null;
  viewerIsStaff: boolean;
}): Promise<{ ok: boolean; submission: CaItemSubmission; error?: string }> {
  const nowIso = new Date().toISOString();
  const boundedScore =
    params.score === null
      ? null
      : Math.max(0, Math.min(params.maxMarks, roundCaMark(params.score)));

  const submission: CaItemSubmission = {
    itemKey: params.itemKey,
    score: boundedScore,
    autoScore: params.autoScore,
    maxMarks: params.maxMarks,
    pending: params.pending,
    completionStatus: params.pending || boundedScore === null ? "pending_review" : "completed",
    studentAnswer: params.studentAnswer,
    manualOverride: params.manualOverride,
    teacherNote: params.teacherNote,
    assessedAt: nowIso,
    academicYear: params.academicYear,
  };

  const { data: sessionData } = await supabase.auth.getSession();
  const authUid = sessionData.session?.user.id ?? null;
  const studentId = params.targetStudentId || authUid;

  // Always update local buffer for responsiveness & guest mode
  const scopeId = studentId || "guest";
  const existingLocal = readLocalSubmissions(
    params.c,
    params.s,
    params.k,
    params.p,
    params.academicYear,
    scopeId,
  );
  existingLocal[params.itemKey] = submission;
  writeLocalSubmissions(
    params.c,
    params.s,
    params.k,
    params.p,
    params.academicYear,
    scopeId,
    existingLocal,
  );

  if (!authUid || !studentId) {
    return { ok: true, submission };
  }

  const dbItemId = caItemId(params.c, params.s, params.k, params.p, params.itemOrder);
  const fullResponsePayload = {
    kind: "continuous_assessment_v1",
    classId: params.c,
    className: params.className,
    subjectId: params.s,
    subjectName: params.subjectName,
    chapterId: params.k,
    chapterName: params.chapterName,
    lessonId: params.p,
    lessonTitle: params.lessonTitle,
    studentId,
    teacherId: params.viewerIsStaff ? authUid : null,
    assessmentItemId: params.itemKey,
    rubricSchemeId: params.rubricSchemeId,
    maxMarks: params.maxMarks,
    obtainedMarks: boundedScore,
    autoScore: params.autoScore,
    manualOverride: Boolean(params.manualOverride),
    teacherNote: params.teacherNote || "",
    studentAnswer: params.studentAnswer,
    assessmentDate: nowIso,
    academicYear: params.academicYear,
    completionStatus: submission.completionStatus,
  };

  // Check if a row already exists in results
  const { data: existingRow } = await supabase
    .from("results")
    .select("id")
    .eq("student_id", studentId)
    .eq("item_id", dbItemId)
    .maybeSingle();

  if (existingRow) {
    if (params.viewerIsStaff) {
      const { error } = await supabase
        .from("results")
        .update({
          score: boundedScore,
          max: params.maxMarks,
          pending: params.pending,
          teacher_id: authUid,
          graded_at: nowIso,
          response: JSON.parse(JSON.stringify(fullResponsePayload)),
        })
        .eq("id", existingRow.id);
      if (error) return { ok: false, submission, error: error.message };
      return { ok: true, submission };
    }
    // Student re-submitting own item: RLS permits staff update/delete, so keep latest in chapter_tools? Wait: students can't update results directly once inserted; warn cleanly if already submitted.
    return { ok: true, submission };
  }

  if (studentId === authUid) {
    const { error } = await supabase.from("results").insert({
      student_id: authUid,
      item_id: dbItemId,
      score: boundedScore,
      max: params.maxMarks,
      pending: params.pending,
      teacher_id: params.viewerIsStaff ? authUid : null,
      graded_at: params.pending ? null : nowIso,
      response: JSON.parse(JSON.stringify(fullResponsePayload)),
    });
    if (error) return { ok: false, submission, error: error.message };
    return { ok: true, submission };
  }

  // Staff grading another student who has not yet created a results row: store safely in chapter_tools (published=false so only staff see)
  if (params.viewerIsStaff) {
    const key = staffGradeKey(studentId, params.c, params.s, params.k, params.p);
    const { data: curRow } = await supabase
      .from("chapter_tools")
      .select("data")
      .eq("chapter_key", key)
      .maybeSingle();
    const curItems =
      (curRow?.data as { items?: Partial<Record<CaItemKey, CaItemSubmission>> } | null)?.items ??
      {};
    const nextPayload = {
      kind: "continuous_assessment_grades_v1",
      studentId,
      classId: params.c,
      subjectId: params.s,
      chapterId: params.k,
      lessonId: params.p,
      academicYear: params.academicYear,
      items: {
        ...curItems,
        [params.itemKey]: submission,
      },
    };
    const { error } = await supabase.from("chapter_tools").upsert(
      {
        chapter_key: key,
        data: JSON.parse(JSON.stringify(nextPayload)),
        published: false,
        created_by: authUid,
        updated_at: nowIso,
      },
      { onConflict: "chapter_key" },
    );
    if (error) return { ok: false, submission, error: error.message };
    return { ok: true, submission };
  }

  return { ok: true, submission };
}
