import { GoogleGenAI, Type } from "@google/genai";
import type { SlideStage16Id } from "./slide-schema";

type GenerateMode = "warmup" | "stage" | "full_deck";

type AiGenerateRequestBody = {
  mode?: GenerateMode;
  className?: string;
  subjectName?: string;
  chapterName?: string;
  periodLabel?: string;
  lessonTitle?: string;
  textbookPage?: string;
  textbookGuide?: string;
  outcomes?: string[];
  stage?: SlideStage16Id;
};

const CORE_GENERATE_STAGES: SlideStage16Id[] = [
  "outcomes",
  "warmup",
  "declaration",
  "practice_question",
  "practice_task",
  "practice",
  "individual_work",
  "pair_work",
  "group_work",
  "group_presentation",
  "evaluation",
  "homework",
];

function jsonResponse(payload: unknown, status = 200): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}

function getGeminiClient(): { ai: GoogleGenAI } | { error: string; status: number } {
  const apiKey = process.env["GEMINI_API_KEY"]?.trim();
  if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
    return {
      status: 503,
      error:
        "সার্ভারে GEMINI_API_KEY সেট করা নেই। অনুগ্রহ করে Settings > Secrets-এ গিয়ে GEMINI_API_KEY যুক্ত করুন।",
    };
  }
  return {
    ai: new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: { "User-Agent": "aistudio-build" },
      },
    }),
  };
}

function buildLessonContextPrompt(body: AiGenerateRequestBody): string {
  const cls = body.className?.trim() || "প্রথম";
  const subj = body.subjectName?.trim() || "আমার বাংলা বই";
  const ch = body.chapterName?.trim() || "নির্ধারিত অধ্যায়";
  const per = body.periodLabel?.trim() || "পিরিয়ড ১";
  const lesson = body.lessonTitle?.trim() || ch;
  const tb = body.textbookPage?.trim() || "প্রাসঙ্গিক পৃষ্ঠা";
  const tg = body.textbookGuide?.trim();
  const outcomesText =
    Array.isArray(body.outcomes) && body.outcomes.length > 0
      ? body.outcomes.map((o, i) => `  ${i + 1}. ${o}`).join("\n")
      : "  (পাঠের উপযোগী প্রাথমিক স্তরের শিখনফল বিবেচনা করো)";

  return `পাঠের তথ্য (বাংলাদেশ প্রাথমিক বিদ্যালয় NCTB):
- শ্রেণি: ${cls}
- বিষয়: ${subj}
- অধ্যায়/পাঠ: ${ch}
- পিরিয়ড: ${per}
- আজকের পাঠ শিরোনাম: ${lesson}
- পাঠ্যবই পৃষ্ঠা: ${tb}${tg ? `\n- শিক্ষক সহায়িকা (TG): ${tg}` : ""}
- নির্ধারিত শিখনফল:
${outcomesText}`;
}

const VISUAL_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    emoji: { type: Type.STRING },
    label: { type: Type.STRING },
    caption: { type: Type.STRING },
  },
  required: ["emoji", "label", "caption"],
};

const STAGE_CONTENT_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    stage: { type: Type.STRING },
    title: { type: Type.STRING },
    subtitle: { type: Type.STRING },
    body: { type: Type.STRING },
    speechText: { type: Type.STRING },
    outcomes: { type: Type.ARRAY, items: { type: Type.STRING } },
    visuals: { type: Type.ARRAY, items: VISUAL_SCHEMA },
    questions: { type: Type.ARRAY, items: { type: Type.STRING } },
    readingLines: { type: Type.ARRAY, items: { type: Type.STRING } },
    groups: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          name: { type: Type.STRING },
          emoji: { type: Type.STRING },
          instruction: { type: Type.STRING },
        },
        required: ["name", "emoji", "instruction"],
      },
    },
    evaluationPrompt: { type: Type.STRING },
    evaluationOptions: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          label: { type: Type.STRING },
          correct: { type: Type.BOOLEAN },
        },
        required: ["label", "correct"],
      },
    },
    homework: { type: Type.STRING },
    videoSearchHint: { type: Type.STRING },
  },
  required: ["title", "body", "speechText"],
};

const WARMUP_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    title: { type: Type.STRING },
    subtitle: { type: Type.STRING },
    body: { type: Type.STRING },
    speechText: { type: Type.STRING },
    visuals: { type: Type.ARRAY, items: VISUAL_SCHEMA },
    questions: { type: Type.ARRAY, items: { type: Type.STRING } },
    videoSearchHint: { type: Type.STRING },
  },
  required: ["title", "body", "speechText", "visuals", "questions", "videoSearchHint"],
};

async function callGeminiWithRetry(
  ai: GoogleGenAI,
  params: Parameters<typeof ai.models.generateContent>[0],
  maxRetries = 3,
): Promise<Awaited<ReturnType<typeof ai.models.generateContent>>> {
  let attempt = 0;
  while (true) {
    try {
      return await ai.models.generateContent(params);
    } catch (err: unknown) {
      attempt++;
      const errObj = err as { status?: number; code?: number; message?: string };
      const status = errObj?.status || errObj?.code || 0;
      const msg = String(errObj?.message || "");
      if (
        (status === 503 ||
          status === 429 ||
          msg.includes("503") ||
          msg.includes("429") ||
          msg.includes("high demand") ||
          msg.includes("UNAVAILABLE")) &&
        attempt < maxRetries
      ) {
        await new Promise((res) => setTimeout(res, attempt * 2500));
        continue;
      }
      throw err;
    }
  }
}

export async function handleSlideAiGenerateApi(request: Request): Promise<Response> {
  if (request.method !== "POST") {
    return jsonResponse({ ok: false, error: "Method not allowed" }, 405);
  }

  let body: AiGenerateRequestBody;
  try {
    body = (await request.json()) as AiGenerateRequestBody;
  } catch {
    return jsonResponse({ ok: false, error: "অবৈধ JSON রিকোয়েস্ট।" }, 400);
  }

  const mode: GenerateMode = body.mode || "warmup";
  if (mode !== "warmup" && mode !== "stage" && mode !== "full_deck") {
    return jsonResponse({ ok: false, error: "অসমর্থিত AI জেনারেশন মোড।" }, 400);
  }

  const clientResult = getGeminiClient();
  if ("error" in clientResult) {
    return jsonResponse({ ok: false, error: clientResult.error }, clientResult.status);
  }

  const { ai } = clientResult;
  const contextText = buildLessonContextPrompt(body);

  try {
    if (mode === "warmup") {
      const prompt = `তুমি বাংলাদেশের প্রাথমিক বিদ্যালয়ের অভিজ্ঞ মাস্টার ট্রেইনার ও শিশু-বান্ধব শিক্ষক।
নিচের পাঠের তথ্যের ওপর ভিত্তি করে "আবেগ সৃষ্টি / শিখন পরিবেশ সৃষ্টি / বাস্তব পর্যায়" (Warm-up & Real-life Connection) স্লাইডের জন্য আকর্ষণীয়, স্পষ্ট ও শ্রেণিকক্ষ-উপযোগী কনটেন্ট বাংলায় তৈরি করো।

${contextText}

নির্দেশনা:
1. "title": সংক্ষিপ্ত ও আকর্ষণীয় বাংলা শিরোনাম।
2. "subtitle": শিক্ষক ও শিক্ষার্থীদের জন্য ১ লাইনের নির্দেশনা।
3. "body": শ্রেণিকক্ষে বাস্তব উপকরণ, ছবি বা ভিডিও দেখিয়ে আবেগ সৃষ্টি করার ২-৩ বাক্যের স্পষ্ট নির্দেশনা (যাতে শিশুরা সহজে বুঝতে ও অংশ নিতে পারে)।
4. "visuals": ঠিক ৩টি বাস্তব জীবনভিত্তিক উদাহরণ/কার্ড (প্রতিটিতে উপযুক্ত emoji, ২-৪ শব্দের label, এবং ১ বাক্যের caption)।
5. "questions": শিশুদের ভাবনার জন্য ২-৩টি সহজ মৌখিক প্রশ্ন (বাংলায়)।
6. "videoSearchHint": এই পাঠ ও শিখনফল অনুযায়ী YouTube-এ উপযুক্ত শিশু-বান্ধব শিক্ষামূলক ভিডিও খোঁজার একটি সার্চ বাক্য।
7. "speechText": শিক্ষক ক্লাসে পড়ে শোনাবেন এমন ১-২ বাক্যের প্রাণবন্ত বাংলা বার্তা।`;

      const response = await callGeminiWithRetry(ai, {
        model: "gemini-4-hydrogen",
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          responseSchema: WARMUP_SCHEMA,
        },
      });

      const text = response.text?.trim();
      if (!text) {
        return jsonResponse({ ok: false, error: "AI থেকে খালি উত্তর পাওয়া গেছে।" }, 502);
      }
      const data = JSON.parse(text) as Record<string, unknown>;
      return jsonResponse({ ok: true, mode, data });
    }

    if (mode === "stage") {
      const targetStage = body.stage || "practice";
      const prompt = `তুমি বাংলাদেশের প্রাথমিক বিদ্যালয়ের অভিজ্ঞ মাস্টার ট্রেইনার।
নিচের পাঠের তথ্যের ওপর ভিত্তি করে "${targetStage}" ধাপের জন্য একটি পূর্ণাঙ্গ, ১৬:৯ প্রোজেক্টর-বান্ধব ও শিশু-সহায়ক স্লাইড কনটেন্ট বাংলায় তৈরি করো।

${contextText}

নির্দেশনা:
- লেখা সংক্ষিপ্ত, স্পষ্ট ও বড় পর্দায় পড়ার উপযোগী রাখবে (কার্ড প্রতি ১-২ বাক্য)।
- ধাপ অনুযায়ী প্রয়োজনীয় ফিল্ডগুলো (outcomes / visuals / questions / readingLines / groups / evaluationPrompt+evaluationOptions / homework / videoSearchHint) পূরণ করবে।
- অনুশীলনমূলক বা দলীয় কাজ হলে ২টি দল বা ২-৩টি কার্ড দেবে।
- মূল্যায়ন হলে ১টি প্রশ্ন ও ৩টি অপশন দেবে (সঠিক উত্তর ১টিতে correct: true, বাকিগুলোতে correct: false)।`;

      const response = await callGeminiWithRetry(ai, {
        model: "gemini-4-hydrogen",
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          responseSchema: STAGE_CONTENT_SCHEMA,
        },
      });

      const text = response.text?.trim();
      if (!text) {
        return jsonResponse({ ok: false, error: "AI থেকে খালি উত্তর পাওয়া গেছে।" }, 502);
      }
      const data = JSON.parse(text) as Record<string, unknown>;
      return jsonResponse({ ok: true, mode, data });
    }

    // mode === "full_deck": generate core stages 3..14 in one structured call
    const prompt = `তুমি বাংলাদেশের প্রাথমিক বিদ্যালয়ের অভিজ্ঞ কারিকুলাম বিশেষজ্ঞ।
নিচের পাঠের তথ্যের ওপর ভিত্তি করে পাঠ উপস্থাপনের ১২টি মূল ধাপের (slides) জন্য ১৬:৯ স্ক্রিন উপযোগী কনটেন্ট বাংলায় তৈরি করো। (স্বাগতম, শিক্ষক ও পাঠ পরিচিতি এবং ধন্যবাদ স্লাইড আলাদাভাবে সিস্টেম বসাবে, তাই সেগুলো বাদ দিয়ে নিচের ঠিক ১২টি stage তৈরি করো।)

${contextText}

প্রয়োজনীয় ১২টি stage নাম (হুবহু এই ক্রম ও stage কী ব্যবহার করবে):
${CORE_GENERATE_STAGES.map((st, idx) => `${idx + 1}. "${st}"`).join("\n")}

গুরুত্বপূর্ণ নির্দেশনা:
- প্রতিটি স্লাইড ১৬:৯ নন-স্ক্রলিং ফ্রেমে সুন্দরভাবে বসতে হবে; তাই লেখা স্পষ্ট, শিশু-বান্ধব ও পরিমিত রাখো।
- "outcomes" ধাপে ৩-৪টি নির্দিষ্ট শিখনফল (outcomes অ্যারে) দাও।
- "warmup" ধাপে ৩টি visuals, ২-৩টি questions, এবং videoSearchHint দাও।
- "declaration" ধাপে body-তে কেবল মূল পাঠ শিরোনামটি (যেমন: "${body.lessonTitle?.trim() || "আজকের পাঠ।"}") ও subtitle-এ উৎসাহমূলক ১টি বাক্য দাও।
- "group_work" ও "group_presentation" ধাপে ৩টি দল (groups: গোলাপ, শাপলা, জবা ইত্যাদি) দাও।
- "evaluation" ধাপে ১টি evaluationPrompt ও ৩টি evaluationOptions (১টিতে correct: true) দাও।
- "homework" ধাপে সংক্ষিপ্ত homework নির্দেশনা দাও।`;

    const response = await callGeminiWithRetry(ai, {
      model: "gemini-4-hydrogen",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            stages: {
              type: Type.ARRAY,
              items: {
                ...STAGE_CONTENT_SCHEMA,
                required: ["stage", "title", "body", "speechText"],
              },
            },
          },
          required: ["stages"],
        },
      },
    });

    const text = response.text?.trim();
    if (!text) {
      return jsonResponse({ ok: false, error: "AI থেকে খালি উত্তর পাওয়া গেছে।" }, 502);
    }
    const parsed = JSON.parse(text) as { stages?: Record<string, unknown>[] };
    return jsonResponse({ ok: true, mode, data: parsed.stages ?? [] });
  } catch (err) {
    console.error("[gemini-slides] AI generation error:", err);
    const message =
      err instanceof Error && err.message
        ? err.message
        : "Gemini API থেকে কনটেন্ট তৈরি করতে সমস্যা হয়েছে।";
    return jsonResponse({ ok: false, error: `AI কনটেন্ট তৈরি ব্যর্থ হয়েছে: ${message}` }, 502);
  }
}
