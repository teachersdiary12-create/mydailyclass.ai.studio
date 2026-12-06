import { createFileRoute, Link } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth, type Role } from "@/lib/auth";
import { AdminLoginCard } from "@/components/AdminLoginCard";

export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [
      { title: "এডমিন — পরিবেশ বন্ধু" },
      { name: "description", content: "ব্যবহারকারী ও ভূমিকা ব্যবস্থাপনা।" },
      { property: "og:title", content: "এডমিন — পরিবেশ বন্ধু" },
      { property: "og:description", content: "ব্যবহারকারী ও ভূমিকা ব্যবস্থাপনা।" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AdminPage,
});

const LABEL: Record<Role, string> = { admin: "এডমিন", teacher: "শিক্ষক", student: "শিক্ষার্থী" };

function AdminPage() {
  const { user, roles, loading, signOut } = useAuth();
  const admin = roles.includes("admin");
  const [users, setUsers] = useState<
    { id: string; full_name: string; email: string; requested_role: string; roles: Role[] }[]
  >([]);

  const load = useCallback(async () => {
    const [{ data: p }, { data: r }] = await Promise.all([
      supabase.from("profiles").select("id,full_name,email,requested_role").order("created_at"),
      supabase.from("user_roles").select("user_id,role"),
    ]);
    setUsers(
      (p ?? []).map((u) => ({
        ...u,
        roles: (r ?? []).filter((x) => x.user_id === u.id).map((x) => x.role as Role),
      })),
    );
  }, []);
  useEffect(() => {
    if (admin) load();
  }, [admin, load]);

  if (loading) return <main className="p-10" />;
  if (!user) {
    return (
      <main className="mx-auto max-w-md space-y-4 px-4 py-8">
        <Link to="/" className="inline-block text-sm font-bold text-primary underline">
          ← হোমে ফিরুন
        </Link>
        <AdminLoginCard redirectPath="/admin" />
      </main>
    );
  }
  if (!admin) {
    return (
      <main className="mx-auto max-w-md space-y-4 px-4 py-10 text-center">
        <div className="card-play space-y-4 p-6">
          <p className="text-lg font-bold">এই পাতা শুধু এডমিনের জন্য।</p>
          <p className="text-sm text-muted-foreground">
            বর্তমানে লগইন করা অ্যাকাউন্ট:{" "}
            <span className="font-semibold text-foreground">{user.email}</span>
          </p>
          <div className="flex flex-wrap justify-center gap-2">
            <button
              type="button"
              onClick={() => signOut()}
              className="rounded-full bg-primary px-5 py-2 text-sm font-bold text-primary-foreground shadow-pop-primary"
            >
              🔐 এডমিন অ্যাকাউন্ট দিয়ে লগইন করুন
            </button>
            <Link to="/" className="rounded-full bg-muted px-4 py-2 text-sm font-bold">
              হোমে ফিরুন
            </Link>
          </div>
        </div>
      </main>
    );
  }

  const toggle = async (uid: string, role: Role, has: boolean) => {
    if (has) {
      const { error } = await supabase
        .from("user_roles")
        .delete()
        .eq("user_id", uid)
        .eq("role", role);
      if (error) alert("মূল এডমিনের এডমিন ভূমিকা সরানো যাবে না।");
    } else await supabase.from("user_roles").insert({ user_id: uid, role });
    load();
  };

  return (
    <main className="mx-auto max-w-4xl space-y-6 px-4 py-6">
      <div className="flex items-center gap-3">
        <Link to="/" className="text-primary underline">
          ← হোম
        </Link>
        <h1 className="text-3xl font-extrabold">এডমিন প্যানেল</h1>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <Link to="/continuous-assessment" search={{ tab: "teacher" }} className="tile p-5">
          <p className="text-xl font-bold">📋 ধারাবাহিক মূল্যায়ন</p>
          <p className="text-sm text-muted-foreground">
            শ্রেণি ও বিষয়ভিত্তিক ৩০/৫০ নম্বরের মূল্যায়ন, স্লাইড ও নম্বর নিয়ন্ত্রণ
          </p>
        </Link>
        <Link to="/admin/slides" className="tile p-5">
          <p className="text-xl font-bold">🎞️ পাঠ উপস্থাপন স্লাইড</p>
          <p className="text-sm text-muted-foreground">
            পিরিয়ডের বিপরীতে ১৫ স্লাইডের কোড ইনপুট, প্রিভিউ ও সংরক্ষণ
          </p>
        </Link>
        <Link to="/admin/icons" className="tile p-5">
          <p className="text-xl font-bold">🎨 আইকন লাইব্রেরি</p>
          <p className="text-sm text-muted-foreground">
            পাঠ ও স্লাইডের জন্য ক্যাটাগরিভিত্তিক আইকন খুঁজুন ও পাথ কপি করুন
          </p>
        </Link>
        <Link to="/admin/tools" className="tile p-5">
          <p className="text-xl font-bold">➕ মূল্যায়ন যুক্ত করুন</p>
          <p className="text-sm text-muted-foreground">শ্রেণি → বিষয় → অধ্যায় বেছে মূল্যায়ন কোড দিন</p>
        </Link>
        <Link to="/teacher" className="tile p-5">
          <p className="text-xl font-bold">📊 ফলাফল ও মূল্যায়ন</p>
          <p className="text-sm text-muted-foreground">শিক্ষার্থীদের ফলাফল ও নম্বর দেওয়া</p>
        </Link>
      </div>
      <h2 className="text-2xl font-bold">ব্যবহারকারী</h2>
      <p className="text-muted-foreground">
        নতুন কেউ অ্যাকাউন্ট খুললে শিক্ষার্থী হিসেবে যুক্ত হয়। শিক্ষক বানাতে "শিক্ষক" বোতামে চাপ দিন।
      </p>
      <div className="space-y-2">
        {users.map((u) => (
          <div key={u.id} className="card-play flex flex-wrap items-center gap-3 p-3">
            <div className="flex-1">
              <p className="font-bold">{u.full_name || "—"}</p>
              <p className="text-sm text-muted-foreground">{u.email}</p>
              {u.requested_role === "teacher" && !u.roles.includes("teacher") && (
                <p className="text-xs font-semibold text-destructive">
                  শিক্ষক হিসেবে নিবন্ধন করেছেন — অনুমোদন দিতে "শিক্ষক" চাপুন
                </p>
              )}
            </div>
            {(["student", "teacher", "admin"] as Role[]).map((r) => {
              const has = u.roles.includes(r);
              return (
                <button
                  key={r}
                  type="button"
                  onClick={() => toggle(u.id, r, has)}
                  className={`rounded-full px-3 py-1 text-sm font-semibold ${has ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"}`}
                >
                  {LABEL[r]}
                </button>
              );
            })}
          </div>
        ))}
      </div>
    </main>
  );
}
