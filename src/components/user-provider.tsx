"use client";
import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { api } from "@/lib/fetcher";
import type { UserDTO } from "@/lib/types";

type Ctx = {
  user: UserDTO | null;
  unread: number;
  demoMode: boolean;
  refresh: () => Promise<void>;
  logout: () => Promise<void>;
  isAdmin: boolean;
  isManager: boolean;
  canManage: boolean;
};

const UserContext = createContext<Ctx | null>(null);

export function UserProvider({ children, initialDemoMode = false }: { children: React.ReactNode; initialDemoMode?: boolean }) {
  const [user, setUser] = useState<UserDTO | null>(null);
  const [unread, setUnread] = useState(0);
  // known on the server, so the demo banner renders on first paint instead of pushing the page down later
  const [demoMode, setDemoMode] = useState(initialDemoMode);

  const refresh = useCallback(async () => {
    try {
      const d = await api<{ user: UserDTO; unreadNotifications: number; demoMode?: boolean }>("/api/auth/me");
      setUser(d.user);
      setUnread(d.unreadNotifications);
      setDemoMode(!!d.demoMode);
    } catch {
      /* handled by api() redirect */
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void refresh();
    const t = setInterval(refresh, 60_000); // poll for in-app notifications
    const onFocus = () => void refresh();
    window.addEventListener("focus", onFocus);
    return () => {
      clearInterval(t);
      window.removeEventListener("focus", onFocus);
    };
  }, [refresh]);

  const logout = useCallback(async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    window.location.href = "/login";
  }, []);

  return (
    <UserContext.Provider
      value={{
        user,
        unread,
        demoMode,
        refresh,
        logout,
        isAdmin: user?.role === "admin",
        isManager: user?.role === "manager",
        canManage: user?.role === "admin" || user?.role === "manager",
      }}
    >
      {children}
    </UserContext.Provider>
  );
}

export function useUser() {
  const c = useContext(UserContext);
  if (!c) throw new Error("useUser must be used within UserProvider");
  return c;
}
