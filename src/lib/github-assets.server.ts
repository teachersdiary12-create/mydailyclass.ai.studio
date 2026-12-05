import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

const DEFAULT_SUPABASE_URL = "https://c--f2ed7a5b-170b-412c-b2ed-e959903c1efb-prod.lovable.cloud";
const DEFAULT_SUPABASE_KEY = "sb_publishable_7OsxBTmvX5-ePJ3j5SF7Jw__9vgdGAc";
const MAX_IMAGE_BYTES = 4 * 1024 * 1024; // 4 MB limit

const ALLOWED_MIME_TO_EXT: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/jpg": "jpg",
  "image/webp": "webp",
};

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
    },
  });
}

function getGithubConfig() {
  const token = (process.env["GITHUB_TOKEN"] || "").trim();
  const owner = (process.env["GITHUB_OWNER"] || "teachersdiary12-create").trim();
  const repo = (process.env["GITHUB_REPO"] || "mydailyclass.ai.studio").trim();
  const branch = (process.env["GITHUB_BRANCH"] || "main").trim();
  return { token, owner, repo, branch };
}

function getSupabaseConfig() {
  const url = (process.env["SUPABASE_URL"] || DEFAULT_SUPABASE_URL).replace(/\/+$/, "");
  const key = (process.env["SUPABASE_PUBLISHABLE_KEY"] || DEFAULT_SUPABASE_KEY).trim();
  return { url, key };
}

async function verifyAdminOrStaff(
  request: Request,
): Promise<
  { ok: true; userId: string; token: string; roles: string[] } | { ok: false; response: Response }
> {
  const authHeader = request.headers.get("authorization") || "";
  if (!authHeader.startsWith("Bearer ")) {
    return {
      ok: false,
      response: jsonResponse({ ok: false, error: "অনুমতি নেই — প্রথমে এডমিন হিসেবে লগইন করুন।" }, 401),
    };
  }
  const jwt = authHeader.slice("Bearer ".length).trim();
  if (!jwt || jwt.split(".").length !== 3) {
    return {
      ok: false,
      response: jsonResponse({ ok: false, error: "অবৈধ সেশন টোকেন।" }, 401),
    };
  }

  const { url, key } = getSupabaseConfig();
  try {
    const userRes = await fetch(`${url}/auth/v1/user`, {
      headers: {
        apikey: key,
        Authorization: `Bearer ${jwt}`,
      },
    });
    if (!userRes.ok) {
      return {
        ok: false,
        response: jsonResponse({ ok: false, error: "সেশন যাচাই ব্যর্থ হয়েছে। পুনরায় লগইন করুন।" }, 401),
      };
    }
    const userJson = (await userRes.json()) as { id?: string };
    const userId = userJson.id;
    if (!userId) {
      return {
        ok: false,
        response: jsonResponse({ ok: false, error: "ব্যবহারকারীর পরিচয় পাওয়া যায়নি।" }, 401),
      };
    }

    const roleRes = await fetch(
      `${url}/rest/v1/user_roles?user_id=eq.${encodeURIComponent(userId)}&select=role`,
      {
        headers: {
          apikey: key,
          Authorization: `Bearer ${jwt}`,
        },
      },
    );
    if (!roleRes.ok) {
      return {
        ok: false,
        response: jsonResponse({ ok: false, error: "ব্যবহারকারীর ভূমিকা যাচাই করা যায়নি।" }, 403),
      };
    }
    const rows = (await roleRes.json()) as { role?: string }[];
    const roles = rows.map((r) => String(r.role || "")).filter(Boolean);
    if (!roles.includes("admin") && !roles.includes("teacher")) {
      return {
        ok: false,
        response: jsonResponse(
          { ok: false, error: "শুধুমাত্র অনুমোদিত এডমিন বা শিক্ষক ছবি আপলোড ও পরিবর্তন করতে পারবেন।" },
          403,
        ),
      };
    }

    return { ok: true, userId, token: jwt, roles };
  } catch {
    return {
      ok: false,
      response: jsonResponse({ ok: false, error: "প্রমাণীকরণ সার্ভারে সংযোগ করা যায়নি।" }, 502),
    };
  }
}

function verifyImageMagicBytes(buf: Buffer): "png" | "jpg" | "webp" | null {
  if (buf.length < 12) return null;
  // PNG
  if (
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47 &&
    buf[4] === 0x0d &&
    buf[5] === 0x0a &&
    buf[6] === 0x1a &&
    buf[7] === 0x0a
  ) {
    return "png";
  }
  // JPEG
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return "jpg";
  }
  // WebP
  if (
    buf.subarray(0, 4).toString("ascii") === "RIFF" &&
    buf.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    return "webp";
  }
  return null;
}

function sanitizeSegment(raw: string, fallback: string): string {
  const cleaned = raw
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
  return cleaned || fallback;
}

function resolvePublicUploadPath(publicSrc: string): string | null {
  if (!publicSrc.startsWith("/uploads/lessons/") || publicSrc.includes("..")) return null;
  const baseDir = path.resolve(process.cwd(), "public", "uploads", "lessons");
  const rel = publicSrc.slice("/uploads/lessons/".length);
  const resolved = path.resolve(baseDir, rel);
  if (!resolved.startsWith(baseDir + path.sep)) return null;
  return resolved;
}

async function commitFileToGithub(params: {
  token: string;
  owner: string;
  repo: string;
  branch: string;
  repoPath: string;
  contentBase64: string;
  message: string;
}): Promise<
  { ok: true; sha: string; commitSha: string } | { ok: false; error: string; status: number }
> {
  const apiBase = `https://api.github.com/repos/${encodeURIComponent(params.owner)}/${encodeURIComponent(params.repo)}/contents/${params.repoPath.split("/").map(encodeURIComponent).join("/")}`;
  const headers = {
    Accept: "application/vnd.github+json",
    Authorization: `Bearer ${params.token}`,
    "User-Agent": "TeachersDiary-LessonSlides",
    "Content-Type": "application/json",
    "X-GitHub-Api-Version": "2022-11-28",
  };

  let existingSha: string | undefined;
  try {
    const checkRes = await fetch(`${apiBase}?ref=${encodeURIComponent(params.branch)}`, {
      headers,
    });
    if (checkRes.ok) {
      const existing = (await checkRes.json()) as { sha?: string };
      existingSha = existing.sha;
    }
  } catch {
    // ignore pre-check errors
  }

  const res = await fetch(apiBase, {
    method: "PUT",
    headers,
    body: JSON.stringify({
      message: params.message,
      content: params.contentBase64,
      branch: params.branch,
      ...(existingSha ? { sha: existingSha } : {}),
    }),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    let parsedMsg = `GitHub API ত্রুটি (${res.status})`;
    try {
      const parsed = JSON.parse(errText) as { message?: string };
      if (parsed.message) parsedMsg = `GitHub ত্রুটি (${res.status}): ${parsed.message}`;
    } catch {
      // ignore json parse failure
    }
    return { ok: false, error: parsedMsg, status: res.status };
  }

  const out = (await res.json()) as {
    content?: { sha?: string };
    commit?: { sha?: string };
  };
  return {
    ok: true,
    sha: out.content?.sha || "",
    commitSha: out.commit?.sha || "",
  };
}

async function isImageReferencedElsewhere(params: {
  src: string;
  currentChapterKey?: string | undefined;
  currentPeriodIndex?: number | undefined;
  jwt: string;
}): Promise<boolean> {
  const { url, key } = getSupabaseConfig();
  try {
    const res = await fetch(
      `${url}/rest/v1/lesson_slides?select=chapter_key,period_index,slide_url`,
      {
        headers: {
          apikey: key,
          Authorization: `Bearer ${params.jwt}`,
        },
      },
    );
    if (!res.ok) return true; // Fail safe: keep file if DB cannot be queried
    const rows = (await res.json()) as {
      chapter_key: string;
      period_index: number;
      slide_url: string;
    }[];
    for (const row of rows) {
      if (
        params.currentChapterKey !== undefined &&
        params.currentPeriodIndex !== undefined &&
        row.chapter_key === params.currentChapterKey &&
        row.period_index === params.currentPeriodIndex
      ) {
        continue;
      }
      if (row.slide_url && row.slide_url.includes(params.src)) {
        return true;
      }
    }
    return false;
  } catch {
    return true;
  }
}

export async function handleSlideAssetApi(request: Request): Promise<Response | null> {
  const reqUrl = new URL(request.url);

  // Serve locally stored lesson uploads cleanly even in production node-server builds
  if (reqUrl.pathname.startsWith("/uploads/lessons/") && request.method === "GET") {
    const diskPath = resolvePublicUploadPath(reqUrl.pathname);
    if (!diskPath || !fs.existsSync(diskPath)) return null;
    try {
      const buf = fs.readFileSync(diskPath);
      const ext = path.extname(diskPath).toLowerCase();
      const mime =
        ext === ".png"
          ? "image/png"
          : ext === ".webp"
            ? "image/webp"
            : ext === ".jpg" || ext === ".jpeg"
              ? "image/jpeg"
              : "application/octet-stream";
      return new Response(new Uint8Array(buf), {
        status: 200,
        headers: {
          "content-type": mime,
          "cache-control": "public, max-age=31536000, immutable",
          "x-content-type-options": "nosniff",
        },
      });
    } catch {
      return null;
    }
  }

  if (!reqUrl.pathname.startsWith("/api/slides/")) return null;

  const gh = getGithubConfig();

  if (reqUrl.pathname === "/api/slides/asset-status" && request.method === "GET") {
    const auth = await verifyAdminOrStaff(request);
    if (!auth.ok) return auth.response;
    return jsonResponse({
      ok: true,
      uploadReady: true,
      storageMode: gh.token ? "github" : "database",
      githubConfigured: Boolean(gh.token),
      owner: gh.owner,
      repo: gh.repo,
      branch: gh.branch,
      maxSizeBytes: MAX_IMAGE_BYTES,
      allowedTypes: ["PNG", "JPG", "JPEG", "WebP"],
      missingEnv: gh.token ? [] : ["GITHUB_TOKEN"],
    });
  }

  if (reqUrl.pathname === "/api/slides/upload-image" && request.method === "POST") {
    const auth = await verifyAdminOrStaff(request);
    if (!auth.ok) return auth.response;

    let body: Record<string, unknown>;
    try {
      body = (await request.json()) as Record<string, unknown>;
    } catch {
      return jsonResponse({ ok: false, error: "অবৈধ JSON অনুরোধ।" }, 400);
    }

    const mimeType = String(body["mimeType"] || "")
      .trim()
      .toLowerCase();
    if (
      mimeType === "image/svg+xml" ||
      String(body["fileName"] || "")
        .toLowerCase()
        .endsWith(".svg")
    ) {
      return jsonResponse(
        {
          ok: false,
          error: "নিরাপত্তার কারণে SVG ফাইল অনুমোদিত নয়। অনুগ্রহ করে PNG, JPG বা WebP ছবি আপলোড করুন।",
        },
        400,
      );
    }
    if (!ALLOWED_MIME_TO_EXT[mimeType]) {
      return jsonResponse(
        { ok: false, error: "অসমর্থিত ফাইল ফরম্যাট। শুধুমাত্র PNG, JPG, JPEG অথবা WebP গ্রহণযোগ্য।" },
        400,
      );
    }

    const rawBase64 = String(body["dataBase64"] || "")
      .replace(/^data:[^;]+;base64,/, "")
      .trim();
    if (!rawBase64) {
      return jsonResponse({ ok: false, error: "ছবির ডেটা খালি।" }, 400);
    }

    const buffer = Buffer.from(rawBase64, "base64");
    if (buffer.length === 0 || buffer.length > MAX_IMAGE_BYTES) {
      return jsonResponse(
        {
          ok: false,
          error: `ছবির আকার ৪ মেগাবাইটের মধ্যে হতে হবে (পাওয়া গেছে ${(buffer.length / (1024 * 1024)).toFixed(2)} MB)।`,
        },
        400,
      );
    }

    const detectedExt = verifyImageMagicBytes(buffer);
    if (!detectedExt) {
      return jsonResponse(
        { ok: false, error: "ফাইলটি বৈধ PNG, JPEG বা WebP ছবি নয় (ফাইল হেডার যাচাই ব্যর্থ)।" },
        400,
      );
    }

    const classNum = Math.min(5, Math.max(1, Number(body["classNumber"]) || 1));
    const classDir = `class-${classNum}`;
    const lessonDir = sanitizeSegment(String(body["lessonSlug"] || "lesson-1"), "lesson-1");
    const slideNum = Math.min(99, Math.max(1, Number(body["slideNumber"]) || 1));
    const slidePrefix = `slide-${String(slideNum).padStart(2, "0")}`;
    const uniqueSuffix = `${Date.now().toString(36)}-${crypto.randomBytes(3).toString("hex")}`;
    const finalFileName = `${slidePrefix}-image-${uniqueSuffix}.${detectedExt}`;

    const repoPath = `public/uploads/lessons/${classDir}/${lessonDir}/${finalFileName}`;
    const publicSrc = `/uploads/lessons/${classDir}/${lessonDir}/${finalFileName}`;

    // Mode 1: Commit directly to GitHub when GITHUB_TOKEN is configured
    if (gh.token) {
      const commitRes = await commitFileToGithub({
        token: gh.token,
        owner: gh.owner,
        repo: gh.repo,
        branch: gh.branch,
        repoPath,
        contentBase64: buffer.toString("base64"),
        message: `Upload slide asset ${finalFileName} for ${classDir}/${lessonDir}`,
      });

      if (!commitRes.ok) {
        return jsonResponse(
          { ok: false, error: commitRes.error },
          commitRes.status >= 400 ? commitRes.status : 502,
        );
      }

      const diskPath = resolvePublicUploadPath(publicSrc);
      if (diskPath) {
        try {
          fs.mkdirSync(path.dirname(diskPath), { recursive: true });
          fs.writeFileSync(diskPath, buffer);
        } catch {
          // Non-fatal on read-only container
        }
      }

      return jsonResponse({
        ok: true,
        storageMode: "github",
        src: publicSrc,
        repoPath,
        sha: commitRes.sha,
        commitSha: commitRes.commitSha,
        branch: gh.branch,
        sizeBytes: buffer.length,
      });
    }

    // Mode 2: Instant persistent database-ready image URI when GITHUB_TOKEN is not set
    const canonicalMime =
      detectedExt === "png" ? "image/png" : detectedExt === "webp" ? "image/webp" : "image/jpeg";
    const dataUri = `data:${canonicalMime};base64,${buffer.toString("base64")}`;

    return jsonResponse({
      ok: true,
      storageMode: "database",
      src: dataUri,
      fileName: finalFileName,
      sizeBytes: buffer.length,
    });
  }

  if (reqUrl.pathname === "/api/slides/delete-image" && request.method === "POST") {
    const auth = await verifyAdminOrStaff(request);
    if (!auth.ok) return auth.response;

    let body: Record<string, unknown>;
    try {
      body = (await request.json()) as Record<string, unknown>;
    } catch {
      return jsonResponse({ ok: false, error: "অবৈধ JSON অনুরোধ।" }, 400);
    }

    const src = String(body["src"] || "").trim();
    const currentChapterKey =
      typeof body["chapterKey"] === "string" ? body["chapterKey"] : undefined;
    const currentPeriodIndex =
      typeof body["periodIndex"] === "number" ? body["periodIndex"] : undefined;

    if (!src.startsWith("/uploads/lessons/") || src.includes("..")) {
      return jsonResponse({
        ok: true,
        deletedFromGitHub: false,
        message: "শুধুমাত্র স্লাইড থেকে ছবির রেফারেন্স সরানো হয়েছে।",
      });
    }

    const sharedElsewhere = await isImageReferencedElsewhere({
      src,
      currentChapterKey,
      currentPeriodIndex,
      jwt: auth.token,
    });

    if (sharedElsewhere) {
      return jsonResponse({
        ok: true,
        deletedFromGitHub: false,
        keptBecauseShared: true,
        message:
          "ছবিটি অন্য পাঠে ব্যবহৃত হচ্ছে—তাই রিপোজিটরি থেকে ডিলিট না করে শুধু বর্তমান স্লাইড থেকে সরানো হয়েছে।",
      });
    }

    if (!gh.token) {
      return jsonResponse({
        ok: true,
        deletedFromGitHub: false,
        message: "স্লাইড থেকে সরানো হয়েছে (GITHUB_TOKEN না থাকায় GitHub ফাইল অপরিবর্তিত)।",
      });
    }

    const repoPath = `public${src}`;
    const apiBase = `https://api.github.com/repos/${encodeURIComponent(gh.owner)}/${encodeURIComponent(gh.repo)}/contents/${repoPath.split("/").map(encodeURIComponent).join("/")}`;
    const headers = {
      Accept: "application/vnd.github+json",
      Authorization: `Bearer ${gh.token}`,
      "User-Agent": "TeachersDiary-LessonSlides",
      "Content-Type": "application/json",
      "X-GitHub-Api-Version": "2022-11-28",
    };

    try {
      const getRes = await fetch(`${apiBase}?ref=${encodeURIComponent(gh.branch)}`, { headers });
      if (!getRes.ok) {
        return jsonResponse({
          ok: true,
          deletedFromGitHub: false,
          message: "স্লাইড থেকে ছবির লিংক সরানো হয়েছে।",
        });
      }
      const meta = (await getRes.json()) as { sha?: string };
      if (!meta.sha) {
        return jsonResponse({
          ok: true,
          deletedFromGitHub: false,
          message: "স্লাইড থেকে ছবির লিংক সরানো হয়েছে।",
        });
      }

      const delRes = await fetch(apiBase, {
        method: "DELETE",
        headers,
        body: JSON.stringify({
          message: `Remove unused slide asset ${path.basename(repoPath)}`,
          sha: meta.sha,
          branch: gh.branch,
        }),
      });

      const diskPath = resolvePublicUploadPath(src);
      if (delRes.ok && diskPath && fs.existsSync(diskPath)) {
        try {
          fs.unlinkSync(diskPath);
        } catch {
          // ignore local unlink error
        }
      }

      return jsonResponse({
        ok: true,
        deletedFromGitHub: delRes.ok,
        message: delRes.ok
          ? "ছবিটি নিরাপদভাবে স্লাইড ও GitHub Repository উভয় জায়গা থেকে সরানো হয়েছে।"
          : "স্লাইড থেকে সরানো হয়েছে, তবে GitHub Delete ব্যর্থ হয়েছে।",
      });
    } catch {
      return jsonResponse({
        ok: true,
        deletedFromGitHub: false,
        message: "স্লাইড থেকে ছবির লিংক সরানো হয়েছে।",
      });
    }
  }

  return jsonResponse({ ok: false, error: "Not found" }, 404);
}
