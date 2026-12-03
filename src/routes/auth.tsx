import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import {
  AdminLoginCard,
  checkGoogleOAuthAvailable,
  signInWithGoogleSmart,
} from "@/components/AdminLoginCard";

type Search = {
  mode?: "up" | undefined;
  role?: "admin" | undefined;
  next?: string | undefined;
};

export const Route = createFileRoute("/auth")({
  validateSearch: (s: Record<string, unknown>): Search => ({
    ...(s["mode"] === "up" ? { mode: "up" } : {}),
    ...(s["role"] === "admin" ? { role: "admin" } : {}),
    ...(typeof s["next"] === "string" && s["next"].startsWith("/") ? { next: s["next"] } : {}),
  }),
  head: () => ({
    meta: [
      { title: "লগইন — পরিবেশ বন্ধু" },
      { name: "description", content: "শিক্ষক, শিক্ষার্থী ও এডমিনের লগইন।" },
      { property: "og:title", content: "লগইন — পরিবেশ বন্ধু" },
      { property: "og:description", content: "শিক্ষক, শিক্ষার্থী ও এডমিনের লগইন।" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const nav = useNavigate();
  const { user, roles, refresh } = useAuth();
  const search = Route.useSearch();
  const [mode, setMode] = useState<"in" | "up" | "admin">(
    search.role === "admin" ? "admin" : search.mode === "up" ? "up" : "in",
  );
  const [category, setCategory] = useState<"student" | "teacher">("student");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [googleReady, setGoogleReady] = useState<boolean | null>(null);

  const nextPath = search.next ?? (mode === "admin" ? "/admin" : "/");

  useEffect(() => {
    checkGoogleOAuthAvailable().then(setGoogleReady);
  }, []);

  useEffect(() => {
    if (search.role === "admin") setMode("admin");
    else if (search.mode === "up") setMode("up");
  }, [search.role, search.mode]);

  useEffect(() => {
    if (!user) return;
    if (mode === "admin" && roles.includes("admin")) {
      nav({ to: nextPath as "/" });
    } else if (mode !== "admin") {
      nav({ to: (search.next ?? "/") as "/" });
    }
  }, [user, roles, mode, nextPath, search.next, nav]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setMsg("");
    if (mode === "in") {
      const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
      if (error) setMsg("ইমেইল বা পাসওয়ার্ড ভুল, অথবা ইমেইল নিশ্চিত করা হয়নি।");
      else await refresh();
    } else if (mode === "up") {
      const { error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: { emailRedirectTo: window.location.origin, data: { full_name: name, category } },
      });
      setMsg(
        error
          ? error.message
          : "আপনার ইমেইলে একটি লিংক পাঠানো হয়েছে। লিংকে চাপ দিয়ে অ্যাকাউন্ট নিশ্চিত করুন।" +
              (category === "teacher" ? " এডমিন অনুমোদন দিলে শিক্ষক প্যানেল চালু হবে।" : ""),
      );
    }
    setBusy(false);
  };

  const sendOtp = async () => {
    if (!email.trim()) {
      setMsg("প্রথমে আপনার ইমেইল লিখুন।");
      return;
    }
    setBusy(true);
    const { error } = await supabase.auth.signInWithOtp({
      email: email.trim(),
      options: { emailRedirectTo: `${window.location.origin}${nextPath}` },
    });
    setMsg(
      error
        ? error.message
        : `${email.trim()} ঠিকানায় লগইন লিংক পাঠানো হয়েছে। ইমেইলের লিংকে ক্লিক করুন।`,
    );
    setBusy(false);
  };

  const google = async () => {
    const r = await signInWithGoogleSmart(nextPath);
    if (r?.error) setMsg(r.error.message || "Google লগইন হয়নি, আবার চেষ্টা করুন।");
  };

  return (
    <main className="mx-auto max-w-md space-y-4 px-4 py-8">
      <div className="flex items-center justify-between">
        <Link to="/" className="text-sm font-bold text-primary underline">
          ← হোম
        </Link>
        <div className="flex gap-1.5 rounded-full bg-card p-1 shadow-pop text-xs font-bold">
          <button
            type="button"
            onClick={() => {
              setMode("in");
              setMsg("");
            }}
            className={`rounded-full px-3 py-1 ${mode === "in" ? "bg-primary text-primary-foreground" : "text-muted-foreground"}`}
          >
            লগইন
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("up");
              setMsg("");
            }}
            className={`rounded-full px-3 py-1 ${mode === "up" ? "bg-primary text-primary-foreground" : "text-muted-foreground"}`}
          >
            রেজিস্ট্রেশন
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("admin");
              setMsg("");
            }}
            className={`rounded-full px-3 py-1 ${mode === "admin" ? "bg-primary text-primary-foreground" : "text-muted-foreground"}`}
          >
            🔐 এডমিন
          </button>
        </div>
      </div>

      {mode === "admin" ? (
        <AdminLoginCard redirectPath={nextPath} />
      ) : (
        <div className="card-play space-y-5 p-6">
          <h1 className="text-3xl font-extrabold">{mode === "in" ? "লগইন" : "নতুন অ্যাকাউন্ট"}</h1>
          {googleReady && (
            <button
              type="button"
              onClick={google}
              className="w-full rounded-xl border-2 border-border bg-card py-3 font-semibold"
            >
              Google দিয়ে চালিয়ে যান
            </button>
          )}
          <form onSubmit={submit} className="space-y-3">
            {mode === "up" && (
              <div className="grid grid-cols-2 gap-2">
                {(
                  [
                    ["student", "শিক্ষার্থী / অভিভাবক"],
                    ["teacher", "শিক্ষক"],
                  ] as const
                ).map(([v, l]) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => setCategory(v)}
                    className={`rounded-xl border-2 py-3 font-bold ${category === v ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card"}`}
                  >
                    {l}
                  </button>
                ))}
              </div>
            )}
            {mode === "up" && (
              <input
                required
                placeholder="পূর্ণ নাম"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-xl border-2 border-border bg-background px-3 py-2"
              />
            )}
            <input
              required
              type="email"
              placeholder="ইমেইল"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-xl border-2 border-border bg-background px-3 py-2"
            />
            <input
              required
              type="password"
              minLength={6}
              placeholder="পাসওয়ার্ড"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-xl border-2 border-border bg-background px-3 py-2"
            />
            <button
              disabled={busy}
              className="w-full rounded-xl bg-primary py-3 font-bold text-primary-foreground"
            >
              {mode === "in" ? "লগইন" : "অ্যাকাউন্ট খুলুন"}
            </button>
          </form>
          {mode === "in" && (
            <button
              type="button"
              disabled={busy}
              onClick={sendOtp}
              className="w-full rounded-xl border-2 border-border bg-muted/50 py-2.5 text-sm font-bold"
            >
              ✉️ পাসওয়ার্ড ছাড়া ইমেইল লিংক দিয়ে লগইন
            </button>
          )}
          {msg && <p className="text-sm text-muted-foreground">{msg}</p>}
          <button
            type="button"
            onClick={() => setMode(mode === "in" ? "up" : "in")}
            className="text-sm text-primary underline"
          >
            {mode === "in" ? "অ্যাকাউন্ট নেই? নতুন খুলুন" : "অ্যাকাউন্ট আছে? লগইন করুন"}
          </button>
        </div>
      )}
    </main>
  );
}
