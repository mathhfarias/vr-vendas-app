// src/hooks/useAuthSession.js
import { useEffect, useState } from "react";
import { supabase } from "../services/supabase";
import { PROFILE_TABLE } from "../constants/appConstants";

export function useAuthSession() {
  const [authChecked, setAuthChecked] = useState(false);
  const [session, setSession] = useState(null);
  const [role, setRole] = useState("user");

  const user = session?.user || null;

  useEffect(() => {
    let sub;
    (async () => {
      try {
        const { data } = await supabase.auth.getSession();
        setSession(data?.session ?? null);

        const { data: listener } = supabase.auth.onAuthStateChange((_event, newSession) => {
          setSession(newSession);
        });

        sub = listener?.subscription;
      } finally {
        setAuthChecked(true);
      }
    })();

    return () => sub?.unsubscribe?.();
  }, []);

  useEffect(() => {
    (async () => {
      try {
        if (!user?.id) {
          setRole("user");
          return;
        }

        const { data, error } = await supabase
          .from(PROFILE_TABLE)
          .select("role")
          .eq("id", user.id)
          .single();

        if (error || !data?.role) {
          try {
            await supabase.from(PROFILE_TABLE).insert([{ id: user.id, role: "user" }]);
          } catch {}
          setRole("user");
          return;
        }

        setRole(data.role === "admin" ? "admin" : "user");
      } catch {
        setRole("user");
      }
    })();
  }, [user?.id]);

  const logout = async () => {
    try {
      await supabase.auth.signOut();
    } catch {}
    setSession(null);
    setRole("user");
  };

  return { authChecked, session, setSession, user, role, logout };
}