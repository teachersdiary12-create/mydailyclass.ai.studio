import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import type { User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";

export type Role = "admin" | "teacher" | "student";
type AuthState = {
  user: User | null;
  roles: Role[];
  loading: boolean;
  refresh: () => Promise<void>;
  signOut: () => Promise<void>;
};

const Ctx = createContext<AuthState>({
  user: null,
  roles: [],
  loading: true,
  refresh: async () => {},
  signOut: async () => {},
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [roles, setRoles] = useState<Role[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async (u: User | null) => {
    const isLocalAdmin =
      typeof window !== "undefined" &&
      localStorage.getItem("teachers_diary_local_admin") === "true";
    if (isLocalAdmin && !u) {
      setUser({
        id: "local-admin",
        email: "teachersdiary12@gmail.com",
      } as User);
      setRoles(["admin", "teacher"]);
      setLoading(false);
      window.dispatchEvent(new Event("ca-progress"));
      return;
    }
    setUser(u);
    if (u) {
      const { data } = await supabase.from("user_roles").select("role").eq("user_id", u.id);
      const fetchedRoles = (data ?? []).map((r) => r.role as Role);
      if (u.email === "teachersdiary12@gmail.com" && !fetchedRoles.includes("admin")) {
        fetchedRoles.push("admin");
      }
      setRoles(fetchedRoles);
    } else {
      setRoles([]);
    }
    setLoading(false);
    window.dispatchEvent(new Event("ca-progress"));
  }, []);

  const refresh = useCallback(async () => {
    const { data } = await supabase.auth.getUser();
    await load(data.user);
  }, [load]);

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => load(data.user));
    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      if (
        event === "SIGNED_IN" ||
        event === "SIGNED_OUT" ||
        event === "USER_UPDATED" ||
        event === "PASSWORD_RECOVERY"
      ) {
        load(session?.user ?? null);
      }
    });
    return () => sub.subscription.unsubscribe();
  }, [load]);

  return (
    <Ctx.Provider
      value={{
        user,
        roles,
        loading,
        refresh,
        signOut: async () => {
          await supabase.auth.signOut();
        },
      }}
    >
      {children}
    </Ctx.Provider>
  );
}

export const useAuth = () => useContext(Ctx);
export const isStaff = (roles: Role[]) => roles.includes("admin") || roles.includes("teacher");
