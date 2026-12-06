import { useEffect, useState } from "react";
import { Download, RotateCcw, Save } from "lucide-react";
import { CaIcon } from "@/components/continuous-assessment/CaIcon";
import { toBn } from "@/lib/assessment-data";
import {
  clampCaMark,
  formatCaMarkBn,
  type CaItemKey,
  type CaItemSubmission,
  type CaLessonConfig,
  type CaRubricScheme,
  type CaScoreSummary,
} from "@/lib/continuous-assessment";

export type CaTeacherEditorProps = {
  rubric: CaRubricScheme;
  config: CaLessonConfig;
  defaultConfig: CaLessonConfig;
  submissions: Partial<Record<CaItemKey, CaItemSubmission>>;
  summary: CaScoreSummary;
  studentDisplayName: string;
  academicYear: string;
  onSaveConfig: (next: CaLessonConfig) => Promise<{ ok: boolean; error?: string }>;
  onSaveItemMark: (payload: {
    itemOrder: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;
    itemKey: CaItemKey;
    score: number | null;
    autoScore: number | null;
    maxMarks: number;
    pending: boolean;
    studentAnswer: unknown;
    manualOverride?: boolean;
    teacherNote?: string;
  }) => Promise<void>;
  savingKey: CaItemKey | null;
};

function formatStudentAnswerPreview(key: CaItemKey, ans: unknown): string {
  if (ans === null || ans === undefined) return "কোনো উত্তর জমা হয়নি";
  if (key === "task_1" || key === "task_2" || key === "item_3" || key === "item_4") {
    if (typeof ans === "string") return ans || "লিখিত বিবরণ নেই";
    const obj = ans as {
      answerText?: string;
      checkedPrompts?: boolean[];
      gameType?: string;
      summaryText?: string;
    };
    if (obj.summaryText) {
      return obj.gameType ? `${obj.summaryText} [${obj.gameType}]` : obj.summaryText;
    }
    const checkedCount = Array.isArray(obj.checkedPrompts)
      ? obj.checkedPrompts.filter(Boolean).length
      : 0;
    const text = (obj.answerText || "").trim();
    const parts = [
      text ? text : null,
      checkedCount > 0 ? `(${toBn(checkedCount)}টি ধাপ সম্পন্ন)` : null,
    ].filter(Boolean);
    return parts.join(" · ") || "লিখিত বিবরণ নেই";
  }
  if (key === "mcq" && Array.isArray(ans)) {
    return ans.map((v, i) => `${toBn(i + 1)}. ${v === 0 ? "ক" : v === 1 ? "খ" : "—"}`).join(" | ");
  }
  if (key === "fill_blanks" && Array.isArray(ans)) {
    return ans.map((v, i) => `${toBn(i + 1)}. ${typeof v === "string" && v ? v : "—"}`).join(" | ");
  }
  if (key === "true_false" && Array.isArray(ans)) {
    return ans.map((v, i) => `${toBn(i + 1)}. ${v ? String(v) : "—"}`).join(" | ");
  }
  if (key === "matching" && typeof ans === "object" && !Array.isArray(ans)) {
    const entries = Object.entries(ans as Record<string, string>);
    if (!entries.length) return "মিলকরণ উত্তর নেই";
    return `${toBn(entries.length)}টি জোড়া মিলানো হয়েছে`;
  }
  return String(ans);
}

const INPUT_CLS =
  "w-full rounded-xl border-2 border-border bg-background px-3 py-2 text-sm font-medium focus:border-primary focus:outline-none";

export function CaTeacherEditor({
  rubric,
  config,
  defaultConfig,
  submissions,
  summary,
  studentDisplayName,
  academicYear,
  onSaveConfig,
  onSaveItemMark,
  savingKey,
}: CaTeacherEditorProps) {
  const [draft, setDraft] = useState<CaLessonConfig>(() => structuredClone(config));
  const [savingConfig, setSavingConfig] = useState(false);
  const [configMsg, setConfigMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const [markInputs, setMarkInputs] = useState<Record<CaItemKey, string>>(() => {
    const init = {} as Record<CaItemKey, string>;
    for (const item of rubric.items) {
      const sc = submissions[item.key]?.score;
      init[item.key] = sc !== null && sc !== undefined ? String(sc) : "";
    }
    return init;
  });
  const [noteInputs, setNoteInputs] = useState<Record<CaItemKey, string>>(() => {
    const init = {} as Record<CaItemKey, string>;
    for (const item of rubric.items) {
      init[item.key] = submissions[item.key]?.teacherNote || "";
    }
    return init;
  });
  const [markErrors, setMarkErrors] = useState<Partial<Record<CaItemKey, string>>>({});
  const [markSavedNotice, setMarkSavedNotice] = useState<string | null>(null);

  useEffect(() => {
    setDraft(structuredClone(config));
  }, [config]);

  useEffect(() => {
    const nextMarks = {} as Record<CaItemKey, string>;
    const nextNotes = {} as Record<CaItemKey, string>;
    for (const item of rubric.items) {
      const sc = submissions[item.key]?.score;
      nextMarks[item.key] = sc !== null && sc !== undefined ? String(sc) : "";
      nextNotes[item.key] = submissions[item.key]?.teacherNote || "";
    }
    setMarkInputs(nextMarks);
    setNoteInputs(nextNotes);
    setMarkErrors({});
  }, [rubric.items, submissions]);

  const handleSaveConfigClick = async () => {
    setSavingConfig(true);
    setConfigMsg(null);
    const res = await onSaveConfig(draft);
    setSavingConfig(false);
    setConfigMsg(
      res.ok
        ? { ok: true, text: "পাঠভিত্তিক কাজ ও প্রশ্ন সফলভাবে সংরক্ষিত ও প্রকাশিত হয়েছে ✓" }
        : { ok: false, text: `সংরক্ষণ ব্যর্থ হয়েছে: ${res.error || "ত্রুটি"}` },
    );
  };

  const handleResetDefault = () => {
    setDraft(structuredClone(defaultConfig));
    setConfigMsg({
      ok: true,
      text: "ডিফল্ট পাঠ্যবইভিত্তিক টেমপ্লেট লোড করা হয়েছে। স্থায়ী করতে 'সংরক্ষণ ও প্রকাশ করুন' চাপুন।",
    });
  };

  const handleSaveRowMark = async (item: (typeof rubric.items)[number]) => {
    setMarkSavedNotice(null);
    const rawStr = (markInputs[item.key] ?? "").trim();
    if (rawStr === "") {
      setMarkErrors((prev) => ({ ...prev, [item.key]: "অনুগ্রহ করে নম্বর লিখুন।" }));
      return;
    }
    const checked = clampCaMark(Number(rawStr), item.maxMarks);
    if (!checked.ok) {
      setMarkErrors((prev) => ({ ...prev, [item.key]: checked.error }));
      return;
    }
    setMarkErrors((prev) => {
      const next = { ...prev };
      delete next[item.key];
      return next;
    });

    const existing = submissions[item.key];
    const noteTrimmed = (noteInputs[item.key] ?? "").trim();
    await onSaveItemMark({
      itemOrder: item.order,
      itemKey: item.key,
      score: checked.value,
      autoScore: existing?.autoScore ?? null,
      maxMarks: item.maxMarks,
      pending: false,
      studentAnswer: existing?.studentAnswer ?? null,
      manualOverride: true,
      ...(noteTrimmed ? { teacherNote: noteTrimmed } : {}),
    });
    setMarkSavedNotice(
      `${item.title}-এর নম্বর (${formatCaMarkBn(checked.value)}/${formatCaMarkBn(item.maxMarks)}) সংরক্ষিত হয়েছে ✓`,
    );
  };

  const handleExportCsv = () => {
    const header = [
      "শিক্ষার্থী",
      "শ্রেণি",
      "বিষয়",
      "অধ্যায়",
      "পাঠ",
      "শিক্ষাবর্ষ",
      "উপাংশ",
      "আইটেম",
      "পূর্ণমান",
      "প্রাপ্ত নম্বর",
      "অবস্থা",
      "শিক্ষার্থীর উত্তর",
      "শিক্ষকের মন্তব্য",
    ];
    const rows = rubric.items.map((item) => {
      const sub = submissions[item.key];
      const itemSummary = summary.byItem[item.key];
      const statusText =
        itemSummary.status === "completed"
          ? "সম্পন্ন"
          : itemSummary.status === "pending_review"
            ? "মূল্যায়ন অপেক্ষমাণ"
            : "অসম্পূর্ণ";
      return [
        studentDisplayName,
        config.className,
        config.subjectName,
        config.chapterName,
        config.lessonTitle,
        academicYear,
        item.componentTitle,
        item.title,
        String(item.maxMarks),
        itemSummary.obtained !== null ? String(itemSummary.obtained) : "",
        statusText,
        formatStudentAnswerPreview(item.key, sub?.studentAnswer),
        sub?.teacherNote || "",
      ];
    });
    rows.push([
      studentDisplayName,
      config.className,
      config.subjectName,
      config.chapterName,
      config.lessonTitle,
      academicYear,
      "সর্বমোট",
      `সম্পন্ন ${summary.completedCount}/${rubric.items.length}`,
      String(summary.totalMax),
      String(summary.totalObtained),
      summary.isFullyAssessed ? "সম্পন্ন" : "অসম্পূর্ণ",
      "",
      "",
    ]);
    const csv =
      "\uFEFF" +
      [header, ...rows]
        .map((line) => line.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(","))
        .join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "ধারাবাহিক_মূল্যায়ন_ফলাফল.csv";
    a.click();
  };

  const updateWritten = (
    key: "task_1" | "task_2" | "item_3" | "item_4",
    patch: Partial<CaLessonConfig["task_1"]>,
  ) => {
    setDraft((prev) => ({
      ...prev,
      [key]: { ...prev[key], ...patch },
    }));
  };

  return (
    <div className="space-y-8">
      {/* Section 1: Student Marks & Answers Evaluation Table */}
      <section className="card-play space-y-4 p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
          <div>
            <h2 className="font-display text-2xl font-extrabold">
              শিক্ষার্থীর নম্বর ও উত্তর পর্যালোচনা
            </h2>
            <p className="text-sm font-semibold text-muted-foreground">
              শিক্ষার্থী: <span className="text-foreground">{studentDisplayName}</span> · শিক্ষাবর্ষ{" "}
              {academicYear} · মোট প্রাপ্ত:{" "}
              <span className="font-extrabold text-primary tabular-nums">
                {formatCaMarkBn(summary.totalObtained)} / {formatCaMarkBn(summary.totalMax)}
              </span>
            </p>
          </div>
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-2xl bg-secondary px-4 py-2 text-sm font-extrabold text-secondary-foreground shadow-pop"
          >
            <Download className="h-4 w-4" /> Excel (CSV) ডাউনলোড
          </button>
        </div>

        {markSavedNotice && (
          <div className="rounded-xl border border-emerald-500/40 bg-emerald-50 px-4 py-2.5 text-sm font-bold text-emerald-900">
            {markSavedNotice}
          </div>
        )}

        <div className="overflow-x-auto rounded-2xl border border-border">
          <table className="w-full min-w-[780px] text-left text-sm">
            <thead className="bg-muted/70 text-xs font-extrabold uppercase text-muted-foreground">
              <tr>
                <th className="p-3">আইটেম ও উপাংশ</th>
                <th className="p-3">শিক্ষার্থীর উত্তর</th>
                <th className="p-3 text-center">পূর্ণমান</th>
                <th className="p-3">প্রাপ্ত নম্বর (সংশোধন)</th>
                <th className="p-3">শিক্ষকের মন্তব্য</th>
                <th className="p-3 text-right">সংরক্ষণ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border bg-card">
              {rubric.items.map((item) => {
                const sub = submissions[item.key];
                const itemSum = summary.byItem[item.key];
                const err = markErrors[item.key];
                const busy = savingKey === item.key;

                return (
                  <tr key={item.key} className="align-top hover:bg-muted/20">
                    <td className="p-3">
                      <div className="flex items-center gap-2.5">
                        <CaIcon iconKey={item.icon} size={48} />
                        <div>
                          <p className="font-extrabold text-foreground">{item.title}</p>
                          <p className="text-xs font-semibold text-muted-foreground">
                            {item.componentTitle}
                          </p>
                          <span
                            className={`mt-1 inline-block rounded-lg px-2 py-0.5 text-[11px] font-bold ${
                              itemSum.status === "completed"
                                ? "bg-emerald-100 text-emerald-900"
                                : itemSum.status === "pending_review"
                                  ? "bg-amber-100 text-amber-900"
                                  : "bg-muted text-muted-foreground"
                            }`}
                          >
                            {itemSum.status === "completed"
                              ? "সম্পন্ন"
                              : itemSum.status === "pending_review"
                                ? "নম্বর অপেক্ষমাণ"
                                : "অসম্পূর্ণ"}
                          </span>
                        </div>
                      </div>
                    </td>

                    <td className="max-w-[260px] p-3 text-xs font-medium leading-relaxed text-muted-foreground">
                      <p className="line-clamp-3 text-foreground">
                        {formatStudentAnswerPreview(item.key, sub?.studentAnswer)}
                      </p>
                      {sub?.autoScore !== null && sub?.autoScore !== undefined && (
                        <p className="mt-1 font-bold text-primary tabular-nums">
                          স্বয়ংক্রিয় স্কোর: {formatCaMarkBn(sub.autoScore)}
                        </p>
                      )}
                    </td>

                    <td className="p-3 text-center font-extrabold tabular-nums">
                      {formatCaMarkBn(item.maxMarks)}
                    </td>

                    <td className="p-3">
                      <input
                        type="number"
                        min={0}
                        max={item.maxMarks}
                        step={0.5}
                        value={markInputs[item.key] ?? ""}
                        onChange={(e) =>
                          setMarkInputs((prev) => ({ ...prev, [item.key]: e.target.value }))
                        }
                        placeholder={`০–${item.maxMarks}`}
                        className="w-24 rounded-xl border-2 border-border bg-background px-2.5 py-1.5 text-sm font-bold tabular-nums focus:border-primary focus:outline-none"
                      />
                      {err && <p className="mt-1 text-xs font-bold text-destructive">{err}</p>}
                    </td>

                    <td className="p-3">
                      <input
                        type="text"
                        value={noteInputs[item.key] ?? ""}
                        onChange={(e) =>
                          setNoteInputs((prev) => ({ ...prev, [item.key]: e.target.value }))
                        }
                        placeholder="মন্তব্য…"
                        className="w-40 rounded-xl border-2 border-border bg-background px-2.5 py-1.5 text-xs font-medium focus:border-primary focus:outline-none"
                      />
                    </td>

                    <td className="p-3 text-right">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void handleSaveRowMark(item)}
                        className="inline-flex min-h-[38px] items-center gap-1 rounded-xl bg-primary px-3 py-1.5 text-xs font-extrabold text-primary-foreground shadow-sm disabled:opacity-50"
                      >
                        <Save className="h-3.5 w-3.5" />
                        {busy ? "…" : "সংরক্ষণ"}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Section 2: Lesson Assessment Task & Question Content Editor */}
      <section className="card-play space-y-5 p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
          <div>
            <h2 className="font-display text-2xl font-extrabold">
              পাঠভিত্তিক কাজ, পৃষ্ঠা ও প্রশ্ন সম্পাদনা
            </h2>
            <p className="text-sm font-semibold text-muted-foreground">
              শিক্ষক পাঠ অনুযায়ী কাজ–০১, কাজ–০২, আইটেম–০৩, আইটেম–০৪ ও ক্লাস টেস্টের সব প্রশ্ন কাস্টমাইজ
              করতে পারবেন।
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleResetDefault}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border-2 border-border bg-muted px-3.5 py-1.5 text-xs font-extrabold hover:bg-muted/80"
            >
              <RotateCcw className="h-3.5 w-3.5" /> ডিফল্ট টেমপ্লেট
            </button>
            <button
              type="button"
              disabled={savingConfig}
              onClick={() => void handleSaveConfigClick()}
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-2xl bg-primary px-5 py-2 text-sm font-extrabold text-primary-foreground shadow-pop-primary disabled:opacity-50"
            >
              <Save className="h-4 w-4" />
              {savingConfig ? "সংরক্ষণ হচ্ছে…" : "সংরক্ষণ ও প্রকাশ করুন"}
            </button>
          </div>
        </div>

        {configMsg && (
          <div
            className={`rounded-xl border px-4 py-2.5 text-sm font-bold ${
              configMsg.ok
                ? "border-emerald-500/40 bg-emerald-50 text-emerald-900"
                : "border-destructive/40 bg-destructive/10 text-destructive"
            }`}
          >
            {configMsg.text}
          </div>
        )}

        {/* Written Items 1-4 */}
        <div className="grid gap-4 lg:grid-cols-2">
          {(
            [
              { key: "task_1", label: "কাজ–০১ (পাঠ্যপুস্তক)", icon: "task_01" },
              { key: "task_2", label: "কাজ–০২ (সহায়িকা/অনুশীলন)", icon: "task_02" },
              { key: "item_3", label: "আইটেম–০৩ (শ্রেণিকাজে সক্রিয়তা)", icon: "item_03_classwork" },
              { key: "item_4", label: "আইটেম–০৪ (ভাষাদক্ষতা/বোধগম্যতা)", icon: "item_04_language" },
            ] as const
          ).map(({ key, label, icon }) => {
            const w = draft[key];
            return (
              <div
                key={key}
                className="space-y-3 rounded-2xl border-2 border-border bg-muted/20 p-4"
              >
                <div className="flex items-center gap-2.5">
                  <CaIcon iconKey={icon} size={48} />
                  <h3 className="font-display text-lg font-extrabold">{label}</h3>
                </div>
                <label className="block space-y-1 text-xs font-bold">
                  <span>কাজের শিরোনাম</span>
                  <input
                    type="text"
                    value={w.workTitle}
                    onChange={(e) => updateWritten(key, { workTitle: e.target.value })}
                    className={INPUT_CLS}
                  />
                </label>
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="block space-y-1 text-xs font-bold">
                    <span>বই / সহায়িকার নাম</span>
                    <input
                      type="text"
                      value={w.bookName}
                      onChange={(e) => updateWritten(key, { bookName: e.target.value })}
                      className={INPUT_CLS}
                    />
                  </label>
                  <label className="block space-y-1 text-xs font-bold">
                    <span>পৃষ্ঠা নম্বর</span>
                    <input
                      type="text"
                      value={w.pageNumber}
                      onChange={(e) => updateWritten(key, { pageNumber: e.target.value })}
                      className={INPUT_CLS}
                    />
                  </label>
                </div>
                <label className="block space-y-1 text-xs font-bold">
                  <span>নির্দেশনা</span>
                  <textarea
                    rows={2}
                    value={w.instruction}
                    onChange={(e) => updateWritten(key, { instruction: e.target.value })}
                    className={INPUT_CLS}
                  />
                </label>
                <label className="block space-y-1 text-xs font-bold">
                  <span>মূল্যায়নের ধাপ / প্রশ্ন (প্রতি লাইনে একটি)</span>
                  <textarea
                    rows={3}
                    value={w.prompts.join("\n")}
                    onChange={(e) =>
                      updateWritten(key, {
                        prompts: e.target.value.split("\n"),
                      })
                    }
                    className={INPUT_CLS}
                  />
                </label>
              </div>
            );
          })}
        </div>

        {/* Item 5: MCQ (5 questions, 2 options each) */}
        <div className="space-y-3 rounded-2xl border-2 border-border bg-muted/20 p-4">
          <div className="flex items-center gap-2.5">
            <CaIcon iconKey="multiple_choice" size={48} />
            <h3 className="font-display text-lg font-extrabold">
              বহুনির্বাচনী প্রশ্ন (৫টি প্রশ্ন × ২টি বিকল্প)
            </h3>
          </div>
          <div className="grid gap-3 md:grid-cols-2">
            {draft.mcq.map((q, idx) => (
              <div key={q.id} className="space-y-2 rounded-xl border border-border bg-card p-3">
                <label className="block space-y-1 text-xs font-bold">
                  <span>প্রশ্ন {toBn(idx + 1)}</span>
                  <input
                    type="text"
                    value={q.question}
                    onChange={(e) => {
                      const next = [...draft.mcq];
                      next[idx] = { ...q, question: e.target.value };
                      setDraft((prev) => ({ ...prev, mcq: next }));
                    }}
                    className={INPUT_CLS}
                  />
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {([0, 1] as const).map((optIdx) => (
                    <label key={optIdx} className="block space-y-1 text-xs font-bold">
                      <span>বিকল্প {optIdx === 0 ? "ক" : "খ"}</span>
                      <input
                        type="text"
                        value={q.options[optIdx]}
                        onChange={(e) => {
                          const nextOpts: [string, string] = [...q.options] as [string, string];
                          nextOpts[optIdx] = e.target.value;
                          const next = [...draft.mcq];
                          next[idx] = { ...q, options: nextOpts };
                          setDraft((prev) => ({ ...prev, mcq: next }));
                        }}
                        className={INPUT_CLS}
                      />
                    </label>
                  ))}
                </div>
                <label className="flex items-center gap-2 text-xs font-bold">
                  <span>সঠিক উত্তর:</span>
                  <select
                    value={q.correctIndex}
                    onChange={(e) => {
                      const next = [...draft.mcq];
                      next[idx] = { ...q, correctIndex: Number(e.target.value) as 0 | 1 };
                      setDraft((prev) => ({ ...prev, mcq: next }));
                    }}
                    className="rounded-lg border border-border bg-background px-2.5 py-1 text-xs font-bold"
                  >
                    <option value={0}>বিকল্প ক</option>
                    <option value={1}>বিকল্প খ</option>
                  </select>
                </label>
              </div>
            ))}
          </div>
        </div>

        {/* Item 6: Fill in the blanks */}
        <div className="space-y-3 rounded-2xl border-2 border-border bg-muted/20 p-4">
          <div className="flex items-center gap-2.5">
            <CaIcon iconKey="fill_in_the_blanks" size={48} />
            <h3 className="font-display text-lg font-extrabold">
              শূন্যস্থান পূরণ (শব্দভাণ্ডার + ৫টি বাক্য)
            </h3>
          </div>
          <label className="block space-y-1 text-xs font-bold">
            <span>শব্দভাণ্ডার (কমা , দিয়ে ৫টি শব্দ লিখুন)</span>
            <input
              type="text"
              value={draft.fill.wordBank.join(", ")}
              onChange={(e) =>
                setDraft((prev) => ({
                  ...prev,
                  fill: {
                    ...prev.fill,
                    wordBank: e.target.value
                      .split(",")
                      .map((w) => w.trim())
                      .filter(Boolean),
                  },
                }))
              }
              className={INPUT_CLS}
            />
          </label>
          <div className="space-y-2">
            {draft.fill.items.map((row, idx) => (
              <div
                key={row.id}
                className="grid gap-2 rounded-xl border border-border bg-card p-3 sm:grid-cols-3"
              >
                <input
                  type="text"
                  value={row.before}
                  onChange={(e) => {
                    const next = [...draft.fill.items];
                    next[idx] = { ...row, before: e.target.value };
                    setDraft((prev) => ({ ...prev, fill: { ...prev.fill, items: next } }));
                  }}
                  placeholder="শূন্যস্থানের আগের অংশ"
                  className={INPUT_CLS}
                />
                <input
                  type="text"
                  value={row.answer}
                  onChange={(e) => {
                    const next = [...draft.fill.items];
                    next[idx] = { ...row, answer: e.target.value };
                    setDraft((prev) => ({ ...prev, fill: { ...prev.fill, items: next } }));
                  }}
                  placeholder="সঠিক শব্দ"
                  className={INPUT_CLS}
                />
                <input
                  type="text"
                  value={row.after}
                  onChange={(e) => {
                    const next = [...draft.fill.items];
                    next[idx] = { ...row, after: e.target.value };
                    setDraft((prev) => ({ ...prev, fill: { ...prev.fill, items: next } }));
                  }}
                  placeholder="শূন্যস্থানের পরের অংশ"
                  className={INPUT_CLS}
                />
              </div>
            ))}
          </div>
        </div>

        {/* Item 7 & Item 8 Side-by-Side */}
        <div className="grid gap-4 lg:grid-cols-2">
          {/* Item 7: True/False */}
          <div className="space-y-3 rounded-2xl border-2 border-border bg-muted/20 p-4">
            <div className="flex items-center gap-2.5">
              <CaIcon iconKey="true_false" size={48} />
              <h3 className="font-display text-lg font-extrabold">শুদ্ধ/অশুদ্ধ (৫টি বাক্য)</h3>
            </div>
            <div className="space-y-2">
              {draft.true_false.map((row, idx) => (
                <div
                  key={row.id}
                  className="flex flex-wrap items-center gap-2 rounded-xl border border-border bg-card p-2.5"
                >
                  <input
                    type="text"
                    value={row.statement}
                    onChange={(e) => {
                      const next = [...draft.true_false];
                      next[idx] = { ...row, statement: e.target.value };
                      setDraft((prev) => ({ ...prev, true_false: next }));
                    }}
                    className={`${INPUT_CLS} flex-1`}
                  />
                  <select
                    value={row.answer}
                    onChange={(e) => {
                      const next = [...draft.true_false];
                      next[idx] = { ...row, answer: e.target.value as "শুদ্ধ" | "অশুদ্ধ" };
                      setDraft((prev) => ({ ...prev, true_false: next }));
                    }}
                    className="rounded-xl border-2 border-border bg-background px-2.5 py-2 text-xs font-extrabold"
                  >
                    <option value="শুদ্ধ">শুদ্ধ</option>
                    <option value="অশুদ্ধ">অশুদ্ধ</option>
                  </select>
                </div>
              ))}
            </div>
          </div>

          {/* Item 8: Matching */}
          <div className="space-y-3 rounded-2xl border-2 border-border bg-muted/20 p-4">
            <div className="flex items-center gap-2.5">
              <CaIcon iconKey="matching" size={48} />
              <h3 className="font-display text-lg font-extrabold">মিলকরণ (৫টি জোড়া)</h3>
            </div>
            <div className="space-y-2">
              {draft.matching.map((pair, idx) => (
                <div
                  key={pair.id}
                  className="grid grid-cols-2 gap-2 rounded-xl border border-border bg-card p-2.5"
                >
                  <input
                    type="text"
                    value={pair.leftText}
                    onChange={(e) => {
                      const next = [...draft.matching];
                      next[idx] = { ...pair, leftText: e.target.value };
                      setDraft((prev) => ({ ...prev, matching: next }));
                    }}
                    placeholder="১ম কলাম"
                    className={INPUT_CLS}
                  />
                  <input
                    type="text"
                    value={pair.rightText}
                    onChange={(e) => {
                      const next = [...draft.matching];
                      next[idx] = { ...pair, rightText: e.target.value };
                      setDraft((prev) => ({ ...prev, matching: next }));
                    }}
                    placeholder="৩য় কলাম (সঠিক মিল)"
                    className={INPUT_CLS}
                  />
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
