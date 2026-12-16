"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Bell, ClipboardCheck, ClipboardList, Home, LogOut, Map, QrCode, Repeat, Settings2, ShieldAlert, Trees, User, Users, Leaf,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useState } from "react";
import { toast } from "sonner";
import { api } from "@/lib/fetcher";
import { useUser } from "./user-provider";
import { Logo } from "./logo";
import { ROLE_LABELS, type Role } from "@/lib/constants";

type NavItem = { href: string; label: string; short?: string; icon: React.ComponentType<{ className?: string }>; roles?: Role[]; mobile?: boolean | Role[] };

const NAV: NavItem[] = [
  { href: "/", label: "მთავარი", icon: Home, mobile: true },
  { href: "/my-tasks", label: "ჩემი დავალებები", short: "ჩემი", icon: ClipboardCheck, roles: ["employee", "manager"], mobile: ["employee"] },
  { href: "/scan", label: "QR სკანერი", short: "სკანერი", icon: QrCode, mobile: true },
  { href: "/areas", label: "ტერიტორიები", short: "ზონები", icon: Map, mobile: true },
  { href: "/plants", label: "მცენარეები", icon: Trees },
  { href: "/tasks", label: "დავალებები", short: "დავალება", icon: ClipboardList, roles: ["admin", "manager"], mobile: true },
  { href: "/schedules", label: "გრაფიკები", icon: Repeat, roles: ["admin", "manager"] },
  { href: "/issues", label: "პრობლემები", short: "პრობლემა", icon: ShieldAlert, mobile: true },
  { href: "/species", label: "სახეობები", icon: Leaf, roles: ["admin"] },
  { href: "/users", label: "მომხმარებლები", icon: Users, roles: ["admin"] },
];

function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(href + "/");
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { user, unread, logout, demoMode } = useUser();
  // employees reach task details from "my tasks", so highlight that tab there
  const path = user?.role === "employee" && pathname.startsWith("/tasks/") ? "/my-tasks" : pathname;
  const [resetting, setResetting] = useState(false);

  async function resetDemo() {
    if (!confirm("ყველა მონაცემი წაიშლება და დემო მონაცემები თავიდან ჩაიტვირთება. გავაგრძელოთ?")) return;
    setResetting(true);
    try {
      await api("/api/demo/reset", { method: "POST" });
      toast.success("დემო მონაცემები განახლდა");
      window.location.assign("/");
    } catch (e) {
      toast.error((e as Error).message);
      setResetting(false);
    }
  }
  const items = NAV.filter((n) => !n.roles || (user && n.roles.includes(user.role)));
  // bottom bar: 5 items per role (employee: My tasks; admin/manager: Tasks + Issues)
  const mobileItems = items.filter((n) => n.mobile === true || (user && Array.isArray(n.mobile) && n.mobile.includes(user.role)));

  return (
    <div className="min-h-dvh md:flex">
      {/* Desktop sidebar */}
      <aside className="no-print sticky top-0 hidden h-dvh w-64 shrink-0 flex-col bg-forest text-forest-foreground md:flex">
        <div className="flex h-20 items-center px-5">
          <Link href="/">
            <Logo className="text-lg" />
          </Link>
        </div>
        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-2">
          {!user && Array.from({ length: 7 }).map((_, i) => <div key={i} className="mx-3 my-4 h-4 animate-pulse rounded-full bg-white/10" />)}
          {user && items.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              className={cn(
                "flex items-center gap-3 rounded-full px-4 py-2.5 text-sm text-forest-foreground/75 transition-colors hover:bg-white/10 hover:text-forest-foreground",
                isActive(path, n.href) && "bg-lime font-semibold text-lime-foreground hover:bg-lime hover:text-lime-foreground"
              )}
            >
              <n.icon className="size-4" />
              {n.label}
            </Link>
          ))}
        </nav>
        <div className="border-t border-white/10 p-3">
          <Link href="/profile" className="flex items-center gap-3 rounded-2xl px-3 py-2 hover:bg-white/10">
            <span className="flex size-9 items-center justify-center rounded-full bg-white/10">
              <User className="size-4" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-medium">{user?.name ?? "…"}</span>
              <span className="block truncate text-xs text-forest-foreground/65">{user ? ROLE_LABELS[user.role] : ""}</span>
            </span>
          </Link>
          <button onClick={logout} className="mt-1 flex w-full items-center gap-3 rounded-full px-4 py-2.5 text-sm text-forest-foreground/75 hover:bg-white/10">
            <LogOut className="size-4" /> გასვლა
          </button>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        {demoMode && (
          <div className="no-print overflow-x-auto bg-amber-100 px-4 text-center text-xs whitespace-nowrap text-amber-900">
            <b>დემო რეჟიმი</b>
            <span className="hidden md:inline"> — ნებისმიერს შეუძლია შესვლა ერთი დაჭერით. რეალური გამოყენებისთვის გამორთეთ DEMO_MODE.</span>
            {" · "}
            <button onClick={logout} className="px-1 py-2.5 font-medium underline">როლის შეცვლა</button>
            {user?.role === "admin" && (
              <>
                {" · "}
                <button onClick={resetDemo} disabled={resetting} className="px-1 py-2.5 font-medium underline disabled:opacity-50">
                  {resetting ? "იტვირთება…" : <>დემო მონაცემების <span className="hidden sm:inline">თავიდან </span>ჩატვირთვა</>}
                </button>
              </>
            )}
          </div>
        )}
        {/* Top bar */}
        <header className="no-print sticky top-0 z-30 flex h-16 items-center gap-2 bg-background/85 px-4 backdrop-blur md:px-6">
          <Link href="/" className="md:hidden">
            <Logo />
          </Link>
          <div className="flex-1" />
          <Link href="/notifications" className="relative flex size-11 items-center justify-center rounded-full bg-card shadow-xs hover:bg-accent" aria-label="შეტყობინებები">
            <Bell className="size-5" />
            {unread > 0 && (
              <span className="absolute -top-0.5 -right-0.5 flex min-w-5 items-center justify-center rounded-full bg-destructive px-1 text-[11px] font-semibold text-white">
                {unread > 99 ? "99+" : unread}
              </span>
            )}
          </Link>
          <Link href="/profile" className="flex size-11 items-center justify-center rounded-full bg-card shadow-xs hover:bg-accent md:hidden" aria-label="პროფილი">
            <Settings2 className="size-5" />
          </Link>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 pt-2 pb-32 md:px-8 md:pt-4 md:pb-12">{children}</main>

        {/* Mobile bottom navigation */}
        <nav className="no-print fixed inset-x-2 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-30 rounded-full bg-forest p-1 text-forest-foreground shadow-[0_12px_32px_-8px_oklch(0.2_0.05_145/0.55)] md:hidden">
          <div className="grid h-16 grid-cols-5 gap-0.5">
            {!user && Array.from({ length: 5 }).map((_, i) => <span key={i} />)}
            {user && mobileItems.map((n) => (
              <Link
                key={n.href}
                href={n.href}
                aria-current={isActive(path, n.href) ? "page" : undefined}
                className={cn(
                  "flex flex-col items-center justify-center gap-1 rounded-full text-[11px] tracking-tight text-forest-foreground/70 transition-colors",
                  isActive(path, n.href) && "bg-lime font-semibold text-lime-foreground"
                )}
              >
                <n.icon className="size-5" />
                <span className="w-full truncate text-center">{n.short ?? n.label}</span>
              </Link>
            ))}
          </div>
        </nav>
      </div>
    </div>
  );
}
