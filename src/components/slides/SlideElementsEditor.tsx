import { Plus, Sparkles, Trash2 } from "lucide-react";
import { toBn } from "@/lib/assessment-data";
import {
  EXAMPLE_ANIMATED_SLIDE_ELEMENTS,
  type SlideAnimationType,
  type SlideCanvasElement,
  type SlideElementType,
  type SlideFlyDirection,
  type SlideShapeTrigger,
  type SlideShapeVariant,
} from "@/lib/slide-schema";

const inp = "w-full rounded-xl border-2 border-border bg-background px-3 py-1.5 text-xs";

export function SlideElementsEditor({
  elements,
  onChange,
  onShowPreview,
}: {
  elements: SlideCanvasElement[];
  onChange: (next: SlideCanvasElement[]) => void;
  onShowPreview?: () => void;
}) {
  const addElement = (kind: "card" | "trigger" | "image") => {
    const id = `el_${Date.now().toString(36).slice(-5)}`;
    const nextOrder = elements.reduce((m, e) => Math.max(m, e.animation?.order ?? 0), 0) + 1;

    const item: SlideCanvasElement =
      kind === "trigger"
        ? {
            id,
            type: "button",
            shapeVariant: "pill",
            emoji: "👆",
            content: "এখানে চাপ দিয়ে উত্তর দেখো",
            x: 22,
            y: 44,
            w: 56,
            h: 18,
            bgColor: "#FEF3C7",
            textColor: "#0F172A",
            borderColor: "#F59E0B",
            fontSize: 22,
            textAlign: "center",
            animation: { type: "bounce", duration: 0.45, order: nextOrder },
            trigger: {
              triggerId: `trig_${id}`,
              targetElementIds: elements[0] ? [elements[0].id] : [],
              action: "toggle",
              hint: "চাপ দিন",
            },
          }
        : kind === "image"
          ? {
              id,
              type: "image",
              shapeVariant: "rounded_box",
              content: "ছবি",
              imageUrl: "/allicon/people_icons/student.webp",
              x: 62,
              y: 12,
              w: 32,
              h: 56,
              bgColor: "#FFFFFF",
              textColor: "#0F172A",
              borderColor: "#CBD5E1",
              animation: { type: "zoom", duration: 0.45, order: nextOrder },
            }
          : {
              id,
              type: "card",
              shapeVariant: "rounded_box",
              emoji: "✨",
              content: "নতুন অ্যানিমেটেড কার্ড",
              x: 10,
              y: Math.min(72, 10 + elements.length * 22),
              w: 80,
              h: 22,
              bgColor: "#EFF6FF",
              textColor: "#0F172A",
              borderColor: "#3B82F6",
              fontSize: 24,
              textAlign: "center",
              animation: { type: "flyIn", direction: "bottom", duration: 0.42, order: nextOrder },
            };

    onChange([...elements, item]);
  };

  const updateAt = (idx: number, patch: Partial<SlideCanvasElement>) => {
    onChange(elements.map((el, i) => (i === idx ? { ...el, ...patch } : el)));
  };

  const removeAt = (idx: number) => {
    const removedId = elements[idx]?.id;
    const remaining = elements
      .filter((_, i) => i !== idx)
      .map((el) =>
        el.trigger && removedId
          ? {
              ...el,
              trigger: {
                ...el.trigger,
                targetElementIds: el.trigger.targetElementIds.filter((tid) => tid !== removedId),
              },
            }
          : el,
      );
    onChange(remaining);
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-300 bg-amber-50/70 p-3">
        <p className="text-xs font-bold text-slate-900">
          ✨ এখানে Framer Motion অ্যানিমেশন (Fade, Fly In, Zoom, Bounce) এবং পাওয়ারপয়েন্ট-স্টাইল
          ক্লিক-ট্রিগার শেপ যুক্ত করুন। (এলিমেন্ট থাকলে স্লাইডে ক্যানভাস মোড চালু হবে)
        </p>
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => addElement("card")}
            className="inline-flex items-center gap-1 rounded-full bg-primary px-3 py-1 text-xs font-bold text-primary-foreground"
          >
            <Plus className="h-3.5 w-3.5" /> কার্ড / টেক্সট
          </button>
          <button
            type="button"
            onClick={() => addElement("trigger")}
            className="inline-flex items-center gap-1 rounded-full bg-amber-500 px-3 py-1 text-xs font-bold text-white"
          >
            <Plus className="h-3.5 w-3.5" /> ক্লিক-ট্রিগার শেপ
          </button>
          <button
            type="button"
            onClick={() => addElement("image")}
            className="inline-flex items-center gap-1 rounded-full bg-sky px-3 py-1 text-xs font-bold text-sky-foreground"
          >
            <Plus className="h-3.5 w-3.5" /> ছবি এলিমেন্ট
          </button>
          <button
            type="button"
            onClick={() => {
              onChange(EXAMPLE_ANIMATED_SLIDE_ELEMENTS.map((e) => ({ ...e })));
              onShowPreview?.();
            }}
            className="inline-flex items-center gap-1 rounded-full bg-secondary px-3 py-1 text-xs font-bold text-secondary-foreground"
          >
            <Sparkles className="h-3.5 w-3.5" /> নমুনা ট্রিগার ডেমো লোড
          </button>
          {elements.length > 0 && (
            <button
              type="button"
              onClick={() => onChange([])}
              className="rounded-full bg-destructive/15 px-3 py-1 text-xs font-bold text-destructive"
            >
              সব এলিমেন্ট মুছুন
            </button>
          )}
        </div>
      </div>

      {elements.length === 0 ? (
        <div className="rounded-2xl border-2 border-dashed border-border bg-card p-5 text-center text-xs text-muted-foreground">
          এই স্লাইডে এখনো কোনো ক্যানভাস এলিমেন্ট যুক্ত নেই। সাধারণ ধাপের কাঠামোর পরিবর্তে অ্যানিমেশন ও
          শেপ-ট্রিগার ব্যবহার করতে উপরের বোতামে চাপ দিন।
        </div>
      ) : (
        <div className="space-y-3">
          {elements.map((el, idx) => {
            const anim = el.animation ?? { type: "fade" as SlideAnimationType };
            const otherIds = elements.filter((o) => o.id !== el.id);
            return (
              <div
                key={el.id}
                className="space-y-2.5 rounded-2xl border-2 border-border bg-card p-3.5 shadow-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-2">
                  <div className="flex items-center gap-2 text-xs font-extrabold">
                    <span className="rounded-md bg-muted px-2 py-0.5 font-mono">{el.id}</span>
                    <span>
                      এলিমেন্ট {toBn(idx + 1)} ({el.type})
                    </span>
                    {el.initiallyHidden && (
                      <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-900">
                        শুরুতে লুকানো (ট্রিগারে দেখাবে)
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => removeAt(idx)}
                    className="inline-flex items-center gap-1 rounded-full bg-destructive/15 px-2.5 py-1 text-[11px] font-bold text-destructive"
                  >
                    <Trash2 className="h-3 w-3" /> মুছুন
                  </button>
                </div>

                <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
                  <label className="space-y-1 text-[11px] font-bold">
                    <span>ধরন (Type)</span>
                    <select
                      className={inp}
                      value={el.type}
                      onChange={(e) => updateAt(idx, { type: e.target.value as SlideElementType })}
                    >
                      <option value="card">কার্ড (Card)</option>
                      <option value="text">টেক্সট (Text)</option>
                      <option value="shape">শেপ (Shape)</option>
                      <option value="button">ট্রিগার বোতাম (Button)</option>
                      <option value="image">ছবি (Image)</option>
                    </select>
                  </label>

                  <label className="space-y-1 text-[11px] font-bold">
                    <span>শেপ স্টাইল</span>
                    <select
                      className={inp}
                      value={el.shapeVariant ?? "rounded_box"}
                      onChange={(e) =>
                        updateAt(idx, { shapeVariant: e.target.value as SlideShapeVariant })
                      }
                    >
                      <option value="rounded_box">গোল কোণা বক্স</option>
                      <option value="pill">পিল / ক্যাপসুল</option>
                      <option value="callout">কলআউট (ড্যাশড)</option>
                      <option value="arrow">তীর-মুখী</option>
                      <option value="circle">বৃত্তাকার</option>
                      <option value="star">বিশেষ কার্ড</option>
                    </select>
                  </label>

                  <label className="space-y-1 text-[11px] font-bold">
                    <span>ইমোজি</span>
                    <input
                      className={inp}
                      value={el.emoji ?? ""}
                      onChange={(e) => updateAt(idx, { emoji: e.target.value || undefined })}
                    />
                  </label>

                  <label className="space-y-1 text-[11px] font-bold">
                    <span>ফন্ট সাইজ (px)</span>
                    <input
                      type="number"
                      min={12}
                      max={72}
                      className={inp}
                      value={el.fontSize ?? 24}
                      onChange={(e) => updateAt(idx, { fontSize: Number(e.target.value) || 24 })}
                    />
                  </label>
                </div>

                <div className="grid gap-2.5 sm:grid-cols-2">
                  <label className="space-y-1 text-[11px] font-bold">
                    <span>দৃশ্যমান লেখা (Content)</span>
                    <input
                      className={inp}
                      value={el.content ?? ""}
                      onChange={(e) => updateAt(idx, { content: e.target.value || undefined })}
                    />
                  </label>

                  <label className="space-y-1 text-[11px] font-bold">
                    <span>ছবির লিংক (ঐচ্ছিক Image URL)</span>
                    <input
                      className={inp}
                      placeholder="/allicon/... বা /uploads/..."
                      value={el.imageUrl ?? ""}
                      onChange={(e) => updateAt(idx, { imageUrl: e.target.value || undefined })}
                    />
                  </label>
                </div>

                {/* Coordinates % + Colors */}
                <div className="grid grid-cols-4 gap-2 sm:grid-cols-7">
                  {(
                    [
                      ["x", "X %"],
                      ["y", "Y %"],
                      ["w", "প্রস্থ %"],
                      ["h", "উচ্চতা %"],
                    ] as const
                  ).map(([field, lbl]) => (
                    <label key={field} className="space-y-1 text-[11px] font-bold">
                      <span>{lbl}</span>
                      <input
                        type="number"
                        min={0}
                        max={100}
                        className={inp}
                        value={el[field]}
                        onChange={(e) => updateAt(idx, { [field]: Number(e.target.value) || 0 })}
                      />
                    </label>
                  ))}
                  <label className="space-y-1 text-[11px] font-bold">
                    <span>ব্যাকগ্রাউন্ড</span>
                    <input
                      type="color"
                      className="h-8 w-full cursor-pointer rounded-lg border border-border p-0.5"
                      value={el.bgColor || "#FFFFFF"}
                      onChange={(e) => updateAt(idx, { bgColor: e.target.value })}
                    />
                  </label>
                  <label className="space-y-1 text-[11px] font-bold">
                    <span>লেখার রঙ</span>
                    <input
                      type="color"
                      className="h-8 w-full cursor-pointer rounded-lg border border-border p-0.5"
                      value={el.textColor || "#0F172A"}
                      onChange={(e) => updateAt(idx, { textColor: e.target.value })}
                    />
                  </label>
                  <label className="space-y-1 text-[11px] font-bold">
                    <span>বর্ডার রঙ</span>
                    <input
                      type="color"
                      className="h-8 w-full cursor-pointer rounded-lg border border-border p-0.5"
                      value={el.borderColor || "#CBD5E1"}
                      onChange={(e) => updateAt(idx, { borderColor: e.target.value })}
                    />
                  </label>
                </div>

                {/* Framer Motion Animation Settings */}
                <div className="grid gap-2.5 rounded-xl bg-muted/40 p-2.5 sm:grid-cols-4">
                  <label className="space-y-1 text-[11px] font-bold">
                    <span>অ্যানিমেশন (Motion)</span>
                    <select
                      className={inp}
                      value={anim.type}
                      onChange={(e) =>
                        updateAt(idx, {
                          animation: { ...anim, type: e.target.value as SlideAnimationType },
                        })
                      }
                    >
                      <option value="none">কোনোটি নয়</option>
                      <option value="fade">Fade (মসৃণ প্রকাশ)</option>
                      <option value="flyIn">Fly In (পাশ/উপর থেকে)</option>
                      <option value="zoom">Zoom (বড় হয়ে আসা)</option>
                      <option value="bounce">Bounce (স্প্রিং লাফ)</option>
                    </select>
                  </label>

                  {anim.type === "flyIn" && (
                    <label className="space-y-1 text-[11px] font-bold">
                      <span>দিক (Direction)</span>
                      <select
                        className={inp}
                        value={anim.direction ?? "bottom"}
                        onChange={(e) =>
                          updateAt(idx, {
                            animation: {
                              ...anim,
                              direction: e.target.value as SlideFlyDirection,
                            },
                          })
                        }
                      >
                        <option value="left">বাম থেকে</option>
                        <option value="right">ডান থেকে</option>
                        <option value="top">উপর থেকে</option>
                        <option value="bottom">নিচ থেকে</option>
                      </select>
                    </label>
                  )}

                  <label className="space-y-1 text-[11px] font-bold">
                    <span>ধাপ ক্রম (Order: 0=সাথে সাথে)</span>
                    <input
                      type="number"
                      min={0}
                      max={30}
                      className={inp}
                      value={anim.order ?? 0}
                      onChange={(e) =>
                        updateAt(idx, {
                          animation: { ...anim, order: Math.max(0, Number(e.target.value) || 0) },
                        })
                      }
                    />
                  </label>

                  <label className="flex items-center gap-2 pt-4 text-xs font-bold">
                    <input
                      type="checkbox"
                      checked={Boolean(el.initiallyHidden)}
                      onChange={(e) => updateAt(idx, { initiallyHidden: e.target.checked })}
                      className="h-4 w-4 accent-primary"
                    />
                    <span>শুরুতে লুকানো থাকবে</span>
                  </label>
                </div>

                {/* Audio + Interactive Shape Trigger */}
                <div className="grid gap-2.5 sm:grid-cols-2">
                  <label className="space-y-1 text-[11px] font-bold">
                    <span>ক্লিক অডিও / Speech Text</span>
                    <input
                      className={inp}
                      placeholder="চাপ দিলে যা পড়বে..."
                      value={el.speechText ?? ""}
                      onChange={(e) => updateAt(idx, { speechText: e.target.value || undefined })}
                    />
                  </label>
                  <label className="space-y-1 text-[11px] font-bold">
                    <span>বাংলা MP3 অডিও URL (ঐচ্ছিক)</span>
                    <input
                      className={inp}
                      placeholder="/audio/clip.mp3"
                      value={el.audioUrl ?? ""}
                      onChange={(e) => updateAt(idx, { audioUrl: e.target.value || undefined })}
                    />
                  </label>
                </div>

                <div className="space-y-1.5 rounded-xl border border-amber-300/70 bg-amber-50/40 p-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] font-bold">
                      👆 ক্লিক-ট্রিগার (এই এলিমেন্টে চাপ দিলে অন্য এলিমেন্ট দেখাবে/লুকাবে)
                    </span>
                    {el.trigger ? (
                      <button
                        type="button"
                        onClick={() => updateAt(idx, { trigger: undefined })}
                        className="rounded-full bg-destructive/15 px-2 py-0.5 text-[10px] font-bold text-destructive"
                      >
                        ট্রিগার সরান
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() =>
                          updateAt(idx, {
                            trigger: {
                              triggerId: `trig_${el.id}`,
                              targetElementIds: otherIds[0] ? [otherIds[0].id] : [],
                              action: "toggle",
                              hint: "চাপ দিন",
                            },
                          })
                        }
                        disabled={otherIds.length === 0}
                        className="rounded-full bg-amber-500 px-2.5 py-0.5 text-[10px] font-bold text-white disabled:opacity-40"
                      >
                        + ট্রিগার যুক্ত করুন
                      </button>
                    )}
                  </div>

                  {el.trigger && (
                    <div className="grid gap-2 sm:grid-cols-3">
                      <div className="space-y-1 text-[11px] font-bold">
                        <span>কোন এলিমেন্টে কাজ করবে:</span>
                        <div className="flex flex-wrap gap-1">
                          {otherIds.map((target) => {
                            const checked = el.trigger?.targetElementIds.includes(target.id);
                            return (
                              <label
                                key={target.id}
                                className={`inline-flex cursor-pointer items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] ${
                                  checked
                                    ? "border-primary bg-primary/15 text-primary"
                                    : "border-border bg-card"
                                }`}
                              >
                                <input
                                  type="checkbox"
                                  checked={Boolean(checked)}
                                  onChange={(e) => {
                                    const currentTargets = el.trigger?.targetElementIds ?? [];
                                    const nextTargets = e.target.checked
                                      ? [...currentTargets, target.id]
                                      : currentTargets.filter((t) => t !== target.id);
                                    updateAt(idx, {
                                      trigger: {
                                        ...el.trigger!,
                                        targetElementIds: nextTargets,
                                      },
                                    });
                                  }}
                                />
                                {target.content?.slice(0, 14) || target.id}
                              </label>
                            );
                          })}
                        </div>
                      </div>

                      <label className="space-y-1 text-[11px] font-bold">
                        <span>ট্রিগার অ্যাকশন</span>
                        <select
                          className={inp}
                          value={el.trigger.action}
                          onChange={(e) =>
                            updateAt(idx, {
                              trigger: {
                                ...el.trigger!,
                                action: e.target.value as SlideShapeTrigger["action"],
                              },
                            })
                          }
                        >
                          <option value="reveal">দেখাবে (Reveal)</option>
                          <option value="toggle">দেখাবে/লুকাবে (Toggle)</option>
                          <option value="hide">লুকাবে (Hide)</option>
                          <option value="bounce">লাফিয়ে উঠবে (Bounce)</option>
                        </select>
                      </label>

                      <label className="space-y-1 text-[11px] font-bold">
                        <span>বোতামের ইঙ্গিত (Hint)</span>
                        <input
                          className={inp}
                          value={el.trigger.hint ?? ""}
                          onChange={(e) =>
                            updateAt(idx, {
                              trigger: { ...el.trigger!, hint: e.target.value || undefined },
                            })
                          }
                        />
                      </label>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
