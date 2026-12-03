import { Link } from "@tanstack/react-router";
import { useAuth, isStaff } from "@/lib/auth";

export function UserBar() {
  const { user, roles, loading, signOut } = useAuth();
  if (loading) return <div className="h-10" />;
  return (
    <div className="flex flex-wrap items-center justify-end gap-2 text-sm font-semibold">
      {user ? (
        <>
          {roles.includes("admin") ? (
            <Link
              to="/admin"
              className="rounded-full bg-primary px-4 py-1.5 text-primary-foreground shadow-pop"
            >
              🛡️ এডমিন প্যানেল
            </Link>
          ) : isStaff(roles) ? (
            <Link to="/teacher" className="rounded-full bg-card px-3 py-1 shadow-pop">
              শিক্ষক প্যানেল
            </Link>
          ) : null}
          <button type="button" onClick={signOut} className="rounded-full bg-muted px-3 py-1">
            লগআউট
          </button>
        </>
      ) : (
        <>
          <Link
            to="/auth"
            search={{ role: "admin", next: "/admin" }}
            className="rounded-full bg-card px-3.5 py-1.5 shadow-pop"
          >
            🔐 এডমিন লগইন
          </Link>
          <Link
            to="/auth"
            search={{ mode: "up" }}
            className="rounded-full bg-secondary px-4 py-1.5 text-secondary-foreground shadow-pop"
          >
            রেজিস্ট্রেশন
          </Link>
          <Link
            to="/auth"
            className="rounded-full bg-primary px-4 py-1.5 text-primary-foreground shadow-pop"
          >
            লগইন
          </Link>
        </>
      )}
    </div>
  );
}
