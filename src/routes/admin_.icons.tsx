import { createFileRoute, Link } from "@tanstack/react-router";
import { AdminLoginCard } from "@/components/AdminLoginCard";
import { IconLibrary } from "@/components/IconLibrary";
import { isStaff, useAuth } from "@/lib/auth";

export const Route = createFileRoute("/admin_/icons")({
  head: () => ({
    meta: [
      { title: "আইকন লাইব্রেরি — এডমিন ও শিক্ষক" },
      {
        name: "description",
        content:
          "The Teacher’s Diary ওয়েবসাইটের পাঠটিকা ও স্লাইডের জন্য পুনর্ব্যবহারযোগ্য আইকন লাইব্রেরি।",
      },
      { property: "og:title", content: "আইকন লাইব্রেরি — শিক্ষক ডায়েরি" },
      {
        property: "og:description",
        content: "শ্রেণি, পাঠ উপস্থাপন ও মূল্যায়নের জন্য ক্যাটাগরিভিত্তিক আইকন ভান্ডার।",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AdminIconsPage,
});

function AdminIconsPage() {
  const { user, roles, loading, signOut } = useAuth();

  if (loading) return <main className="p-10" />;

  if (!user) {
    return (
      <main className="mx-auto max-w-md space-y-4 px-4 py-8">
        <Link to="/" className="inline-block text-sm font-bold text-primary underline">
          ← হোমে ফিরুন
        </Link>
        <AdminLoginCard redirectPath="/admin/icons" />
      </main>
    );
  }

  if (!isStaff(roles)) {
    return (
      <main className="mx-auto max-w-md space-y-4 px-4 py-10 text-center">
        <div className="card-play space-y-4 p-6">
          <p className="text-lg font-bold">এই পাতা শুধু এডমিন ও শিক্ষকের জন্য।</p>
          <p className="text-sm text-muted-foreground">বর্তমানে লগইন করা: {user.email}</p>
          <div className="flex flex-wrap justify-center gap-2">
            <button
              type="button"
              onClick={() => signOut()}
              className="rounded-full bg-primary px-5 py-2 text-sm font-bold text-primary-foreground shadow-pop-primary"
            >
              🔐 এডমিন অ্যাকাউন্ট দিয়ে লগইন করুন
            </button>
            <Link to="/" className="rounded-full bg-muted px-4 py-2 text-sm font-bold">
              হোম
            </Link>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-6xl space-y-6 px-4 py-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link to="/admin" className="font-bold text-primary underline">
            ← এডমিন প্যানেল
          </Link>
          <h1 className="text-2xl font-extrabold sm:text-3xl">🎨 আইকন লাইব্রেরি</h1>
        </div>
        <Link
          to="/admin/slides"
          className="rounded-full bg-secondary px-4 py-1.5 text-sm font-bold text-secondary-foreground shadow-pop"
        >
          🎞️ স্লাইড এডিটরে যান
        </Link>
      </div>

      <IconLibrary />
    </main>
  );
}
