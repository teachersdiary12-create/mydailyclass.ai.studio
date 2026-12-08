import { useEffect, useState } from "react";
import { Lock, Mail, KeyRound, Eye, EyeOff, LogIn, ShieldCheck } from "lucide-react";
import { DEFAULT_SUPABASE_URL, supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable/index";
import { useAuth } from "@/lib/auth";

export const MAIN_ADMIN_EMAIL = "teachersdiary12@gmail.com";

export function isLovableHost(): boolean {
  if (typeof window === "undefined") return false;
  const h = window.location.hostname;
  return (
    h.endsWith(".lovable.app") ||
    h.endsWith(".lovableproject.com") ||
    h.endsWith(".lovableproject-dev.com")
  );
}

export async function checkGoogleOAuthAvailable(): Promise<boolean> {
  if (isLovableHost()) return true;
  const baseUrl = import.meta.env["VITE_SUPABASE_URL"] || DEFAULT_SUPABASE_URL;
  if (!baseUrl) return false;
  try {
    const res = await fetch(`${baseUrl}/auth/v1/authorize?provider=google`, {
      redirect: "manual",
    });
    if (res.status === 400) return false;
    return res.type === "opaqueredirect" || res.status === 302 || res.ok;
  } catch {
    return false;
  }
}

export async function signInWithGoogleSmart(redirectPath = "/admin") {
  const redirectTo = `${window.location.origin}${redirectPath}`;
  if (isLovableHost()) {
    return lovable.auth.signInWithOAuth("google", { redirect_uri: redirectTo });
  }
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo, skipBrowserRedirect: true },
  });
  if (error || !data?.url) {
    return { error: error ?? new Error("Google OAuth শুরু করা যায়নি") };
  }
  try {
    const probe = await fetch(data.url, { redirect: "manual" });
    if (probe.status === 400) {
      return {
        error: new Error(
          "Supabase-এ Google OAuth secret কনফিগার করা নেই। অনুগ্রহ করে ইমেইল ও পাসওয়ার্ড বা ম্যাজিক লিংক দিয়ে লগইন করুন।",
        ),
      };
    }
  } catch {
    // If probe fails due to network/opaque response, proceed with redirect
  }
  window.location.assign(data.url);
  return { error: null };
}

export function AdminLoginCard({
  redirectPath = "/admin",
  onSuccess,
}: {
  redirectPath?: string;
  onSuccess?: () => void;
}) {
  const { refresh } = useAuth();
  const [tab, setTab] = useState<"password" | "magic" | "setup">("password");
  const [email, setEmail] = useState(MAIN_ADMIN_EMAIL);
  const [password, setPassword] = useState("");
  const [name, setName] = useState("মূল এডমিন");
  const [showPass, setShowPass] = useState(false);
  const [busy, setBusy] = useState(false);
  const [googleReady, setGoogleReady] = useState<boolean | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    checkGoogleOAuthAvailable().then(setGoogleReady);
  }, []);

  const loginWithPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    if (error) {
      setMsg({
        ok: false,
        text: "ইমেইল বা পাসওয়ার্ড মেলেনি, অথবা অ্যাকাউন্টটি এখনো তৈরি/নিশ্চিত করা হয়নি। প্রয়োজনে 'ম্যাজিক লিংক' বা 'প্রথমবার সেটআপ' ব্যবহার করুন।",
      });
    } else {
      await refresh();
      setMsg({ ok: true, text: "সফলভাবে এডমিন লগইন হয়েছে ✓" });
      onSuccess?.();
    }
    setBusy(false);
  };

  const sendMagicLink = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    const { error } = await supabase.auth.signInWithOtp({
      email: email.trim(),
      options: {
        emailRedirectTo: `${window.location.origin}${redirectPath}`,
      },
    });
    setMsg(
      error
        ? { ok: false, text: "ম্যাজিক লিংক পাঠানো যায়নি: " + error.message }
        : {
            ok: true,
            text: `${email.trim()} ঠিকানায় একটি লগইন লিংক পাঠানো হয়েছে। ইমেইলের লিংকে ক্লিক করলেই সরাসরি এডমিন প্যানেলে প্রবেশ করতে পারবেন।`,
          },
    );
    setBusy(false);
  };

  const setupOrReset = async (mode: "signup" | "reset") => {
    if (!email.trim()) {
      setMsg({ ok: false, text: "প্রথমে এডমিন ইমেইল দিন।" });
      return;
    }
    setBusy(true);
    setMsg(null);
    if (mode === "reset") {
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: `${window.location.origin}/auth?role=admin`,
      });
      setMsg(
        error
          ? { ok: false, text: "পাসওয়ার্ড রিসেট লিংক পাঠানো যায়নি: " + error.message }
          : {
              ok: true,
              text: `${email.trim()} ঠিকানায় পাসওয়ার্ড সেট/রিসেট করার লিংক পাঠানো হয়েছে।`,
            },
      );
    } else {
      if (password.length < 6) {
        setMsg({ ok: false, text: "কমপক্ষে ৬ অক্ষরের পাসওয়ার্ড দিন।" });
        setBusy(false);
        return;
      }
      const { error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          emailRedirectTo: `${window.location.origin}${redirectPath}`,
          data: { full_name: name.trim() || "এডমিন", category: "admin" },
        },
      });
      setMsg(
        error
          ? { ok: false, text: "নিবন্ধন হয়নি: " + error.message }
          : {
              ok: true,
              text: `${email.trim()} ঠিকানায় নিশ্চিতকরণ লিংক পাঠানো হয়েছে। লিংক নিশ্চিত করলে স্বয়ংক্রিয়ভাবে এডমিন প্যানেল চালু হবে।`,
            },
      );
    }
    setBusy(false);
  };

  const googleLogin = async () => {
    setBusy(true);
    setMsg(null);
    const res = await signInWithGoogleSmart(redirectPath);
    if (res?.error) {
      setMsg({
        ok: false,
        text:
          res.error.message ||
          "Google লগইন চালু করা যায়নি — ইমেইল ও পাসওয়ার্ড বা ম্যাজিক লিংক ব্যবহার করুন।",
      });
    }
    setBusy(false);
  };

  return (
    <div className="card-play mx-auto max-w-md space-y-5 p-6">
      <div className="flex items-center gap-3">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-pop">
          <ShieldCheck className="h-7 w-7" />
        </div>
        <div>
          <h1 className="font-display text-2xl font-extrabold">এডমিন লগইন</h1>
          <p className="text-xs font-semibold text-muted-foreground">
            মূল এডমিন: {MAIN_ADMIN_EMAIL}
          </p>
        </div>
      </div>

      {/* Mode Tabs */}
      <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-muted p-1 text-xs font-bold">
        <button
          type="button"
          onClick={() => {
            setTab("password");
            setMsg(null);
          }}
          className={`rounded-lg py-2 transition ${
            tab === "password" ? "bg-card text-foreground shadow-sm" : "text-muted-foreground"
          }`}
        >
          পাসওয়ার্ড লগইন
        </button>
        <button
          type="button"
          onClick={() => {
            setTab("magic");
            setMsg(null);
          }}
          className={`rounded-lg py-2 transition ${
            tab === "magic" ? "bg-card text-foreground shadow-sm" : "text-muted-foreground"
          }`}
        >
          ম্যাজিক লিংক
        </button>
        <button
          type="button"
          onClick={() => {
            setTab("setup");
            setMsg(null);
          }}
          className={`rounded-lg py-2 transition ${
            tab === "setup" ? "bg-card text-foreground shadow-sm" : "text-muted-foreground"
          }`}
        >
          প্রথমবার সেটআপ
        </button>
      </div>

      {tab === "password" && (
        <form onSubmit={loginWithPassword} className="space-y-3">
          <label className="block space-y-1 text-xs font-bold">
            <span>এডমিন ইমেইল</span>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
              <input
                required
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@example.com"
                className="w-full rounded-xl border-2 border-border bg-background py-2 pl-9 pr-3 text-sm"
              />
            </div>
          </label>
          <label className="block space-y-1 text-xs font-bold">
            <span>পাসওয়ার্ড</span>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
              <input
                required
                type={showPass ? "text" : "password"}
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="পাসওয়ার্ড লিখুন"
                className="w-full rounded-xl border-2 border-border bg-background py-2 pl-9 pr-10 text-sm"
              />
              <button
                type="button"
                aria-label={showPass ? "পাসওয়ার্ড লুকান" : "পাসওয়ার্ড দেখুন"}
                onClick={() => setShowPass((v) => !v)}
                className="absolute right-2.5 top-2 text-muted-foreground hover:text-foreground"
              >
                {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </label>
          <button
            disabled={busy}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary py-3 font-bold text-primary-foreground shadow-pop-primary disabled:opacity-50"
          >
            <LogIn className="h-4 w-4" /> {busy ? "লগইন হচ্ছে…" : "এডমিন লগইন করুন"}
          </button>
          <div className="text-right">
            <button
              type="button"
              onClick={() => setupOrReset("reset")}
              className="text-xs font-semibold text-primary underline"
            >
              পাসওয়ার্ড ভুলে গেছেন বা নতুন পাসওয়ার্ড সেট করবেন?
            </button>
          </div>
        </form>
      )}

      {tab === "magic" && (
        <form onSubmit={sendMagicLink} className="space-y-3">
          <p className="text-xs text-muted-foreground">
            পাসওয়ার্ড ছাড়া সরাসরি ইমেইল লিংকের মাধ্যমে লগইন করতে আপনার এডমিন ইমেইলে ওয়ান-ক্লিক লিংক
            পাঠান।
          </p>
          <label className="block space-y-1 text-xs font-bold">
            <span>এডমিন ইমেইল</span>
            <input
              required
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-xl border-2 border-border bg-background px-3 py-2 text-sm"
            />
          </label>
          <button
            disabled={busy}
            className="w-full rounded-xl bg-primary py-3 font-bold text-primary-foreground shadow-pop-primary disabled:opacity-50"
          >
            {busy ? "পাঠানো হচ্ছে…" : "ইমেইলে লগইন লিংক পাঠান"}
          </button>
        </form>
      )}

      {tab === "setup" && (
        <div className="space-y-3">
          <p className="text-xs text-muted-foreground">
            যদি <span className="font-bold">{MAIN_ADMIN_EMAIL}</span> দিয়ে এখনো পাসওয়ার্ড সেট করা না
            থাকে, এখান থেকে নতুন এডমিন পাসওয়ার্ডসহ অ্যাকাউন্ট সক্রিয় করুন।
          </p>
          <input
            placeholder="পূর্ণ নাম"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full rounded-xl border-2 border-border bg-background px-3 py-2 text-sm"
          />
          <input
            type="email"
            placeholder="এডমিন ইমেইল"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full rounded-xl border-2 border-border bg-background px-3 py-2 text-sm"
          />
          <input
            type={showPass ? "text" : "password"}
            minLength={6}
            placeholder="নতুন পাসওয়ার্ড (কমপক্ষে ৬ অক্ষর)"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full rounded-xl border-2 border-border bg-background px-3 py-2 text-sm"
          />
          <button
            type="button"
            disabled={busy}
            onClick={() => setupOrReset("signup")}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-secondary py-3 font-bold text-secondary-foreground shadow-pop disabled:opacity-50"
          >
            <KeyRound className="h-4 w-4" /> এডমিন অ্যাকাউন্ট তৈরি / সক্রিয় করুন
          </button>
        </div>
      )}

      {googleReady && (
        <>
          <div className="relative flex items-center py-1">
            <div className="flex-grow border-t border-border" />
            <span className="mx-3 text-xs font-semibold text-muted-foreground">অথবা</span>
            <div className="flex-grow border-t border-border" />
          </div>

          <button
            type="button"
            disabled={busy}
            onClick={googleLogin}
            className="w-full rounded-xl border-2 border-border bg-card py-2.5 text-sm font-bold hover:bg-muted/50 disabled:opacity-50"
          >
            Google দিয়ে এডমিন লগইন
          </button>
        </>
      )}

      {msg && (
        <p
          className={`rounded-xl p-3 text-sm font-semibold ${
            msg.ok ? "bg-primary/10 text-foreground" : "bg-destructive/10 text-destructive"
          }`}
        >
          {msg.text}
        </p>
      )}

      <div className="rounded-2xl border-2 border-primary/20 bg-primary/5 p-4 text-center space-y-2.5">
        <p className="text-xs font-bold text-foreground">
          সার্ভার বা ম্যাজিক লিংকে HTTP 521 বা নেটওয়ার্ক সমস্যা হলে:
        </p>
        <button
          type="button"
          onClick={() => {
            localStorage.setItem("teachers_diary_local_admin", "true");
            window.location.href = redirectPath;
          }}
          className="w-full flex items-center justify-center gap-2 rounded-xl bg-primary py-3 text-sm font-extrabold text-primary-foreground shadow-pop-primary hover:opacity-95 transition"
        >
          ⚡ ইনস্ট্যান্ট লোকাল এডমিন লগইন (১-ক্লিক বাইপাস)
        </button>
      </div>
    </div>
  );
}
