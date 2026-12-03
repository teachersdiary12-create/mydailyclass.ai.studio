import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable/index";
import { useAuth } from "@/lib/auth";

export const Route = createFileRoute("/auth")({
  validateSearch: (s: Record<string, unknown>): { mode?: "up" } => (s["mode"] === "up" ? { mode: "up" } : {}),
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
  const { user } = useAuth();
  const search = Route.useSearch();
  const [mode, setMode] = useState<"in" | "up">(search.mode === "up" ? "up" : "in");
  const [category, setCategory] = useState<"student" | "teacher">("student");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (user) nav({ to: "/" });
  }, [user, nav]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setMsg("");
    if (mode === "in") {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) setMsg("ইমেইল বা পাসওয়ার্ড ভুল, অথবা ইমেইল নিশ্চিত করা হয়নি।");
    } else {
      const { error } = await supabase.auth.signUp({
        email, password,
        options: { emailRedirectTo: window.location.origin, data: { full_name: name, category } },
      });
      setMsg(error ? error.message : "আপনার ইমেইলে একটি লিংক পাঠানো হয়েছে। লিংকে চাপ দিয়ে অ্যাকাউন্ট নিশ্চিত করুন।" + (category === "teacher" ? " এডমিন অনুমোদন দিলে শিক্ষক প্যানেল চালু হবে।" : ""));
    }
    setBusy(false);
  };

  const google = async () => {
    const r = await lovable.auth.signInWithOAuth("google", { redirect_uri: window.location.origin });
    if (r.error) setMsg("Google লগইন হয়নি, আবার চেষ্টা করুন।");
  };

  return (
    <main className="mx-auto max-w-md px-4 py-10">
      <div className="card-play space-y-5 p-6">
        <h1 className="text-3xl font-extrabold">{mode === "in" ? "লগইন" : "নতুন অ্যাকাউন্ট"}</h1>
        <button type="button" onClick={google} className="w-full rounded-xl border-2 border-border bg-card py-3 font-semibold">Google দিয়ে চালিয়ে যান</button>
        <form onSubmit={submit} className="space-y-3">
          {mode === "up" && (
            <div className="grid grid-cols-2 gap-2">
              {([["student", "শিক্ষার্থী / অভিভাবক"], ["teacher", "শিক্ষক"]] as const).map(([v, l]) => (
                <button key={v} type="button" onClick={() => setCategory(v)} className={`rounded-xl border-2 py-3 font-bold ${category === v ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card"}`}>{l}</button>
              ))}
            </div>
          )}
          {mode === "up" && (
            <input required placeholder="পূর্ণ নাম" value={name} onChange={(e) => setName(e.target.value)} className="w-full rounded-xl border-2 border-border bg-background px-3 py-2" />
          )}
          <input required type="email" placeholder="ইমেইল" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full rounded-xl border-2 border-border bg-background px-3 py-2" />
          <input required type="password" minLength={6} placeholder="পাসওয়ার্ড" value={password} onChange={(e) => setPassword(e.target.value)} className="w-full rounded-xl border-2 border-border bg-background px-3 py-2" />
          <button disabled={busy} className="w-full rounded-xl bg-primary py-3 font-bold text-primary-foreground">{mode === "in" ? "লগইন" : "অ্যাকাউন্ট খুলুন"}</button>
        </form>
        {msg && <p className="text-sm text-muted-foreground">{msg}</p>}
        <button type="button" onClick={() => setMode(mode === "in" ? "up" : "in")} className="text-sm text-primary underline">
          {mode === "in" ? "অ্যাকাউন্ট নেই? নতুন খুলুন" : "অ্যাকাউন্ট আছে? লগইন করুন"}
        </button>
      </div>
    </main>
  );
}
