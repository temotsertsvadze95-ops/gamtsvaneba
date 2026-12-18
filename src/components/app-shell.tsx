"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Bell, ClipboardCheck, ClipboardList, Home, LogOut, Map, QrCode, Repeat, UserRound, ShieldAlert, Trees, User, Users, Leaf,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useEffect, useState } from "react";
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

const onBar = (n: NavItem, role: Role) => n.mobile === true || (Array.isArray(n.mobile) && n.mobile.includes(role));
const allowed = (n: NavItem, role: Role) => !n.roles || n.roles.includes(role);
/** Sections a role can open that are not on the phone bottom bar (listed on /profile on phones). */
export function moreNav(role: Role) {
  return NAV.filter((n) => allowed(n, role) && !onBar(n, role));
}

function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(href + "/");
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { user, unread, logout, demoMode } = useUser();
  // employees reach task details from "my tasks", so highlight that tab there
  const path = user?.role === "employee" && pathname.startsWith("/tasks/") ? "/my-tasks" : pathname;
  const [resetting, setResetting] = useState(false);
  // the top bar is transparent over the hero, and frosts once content scrolls under it
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const f = () => setScrolled(window.scrollY > 4);
    f();
    window.addEventListener("scroll", f, { passive: true });
    return () => window.removeEventListener("scroll", f);
  }, []);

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
  const items = NAV.filter((n) => user && allowed(n, user.role));
  // bottom bar: 5 items per role (employee: My tasks; admin/manager: Tasks + Issues)
  const filtered = items.filter((n) => user && onBar(n, user.role));
  // the raised scan button always sits in the middle of the bar
  const scan = filtered.find((n) => n.href === "/scan");
  const rest = filtered.filter((n) => n !== scan);
  const mobileItems = scan ? [...rest.slice(0, Math.floor(rest.length / 2)), scan, ...rest.slice(Math.floor(rest.length / 2))] : filtered;

  return (
    <div className="relative min-h-dvh md:flex">
      {/* the whole app sits on real foliage, dimmed so glass panels and white text stay readable */}
      <div aria-hidden className="no-print fixed inset-0 -z-10">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/photos/leaves-dark.jpg" alt="" className="size-full object-cover opacity-45" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_70%_0%,transparent,oklch(0.17_0.03_152/0.75)_60%),linear-gradient(to_bottom,oklch(0.17_0.03_152/0.55),oklch(0.15_0.03_152/0.9))]" />
      </div>
      {/* Desktop sidebar */}
      <aside className="no-print sticky top-0 hidden h-dvh w-64 shrink-0 flex-col border-r border-white/10 bg-black/25 text-forest-foreground backdrop-blur-2xl md:flex">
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
          <div className="no-print overflow-x-auto bg-amber-400/15 px-4 backdrop-blur-md text-center text-xs whitespace-nowrap text-amber-200">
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
        <header className={cn("no-print sticky top-0 z-30 flex h-16 items-center gap-2 border-b border-transparent px-4 transition-colors duration-200 md:px-6", scrolled && "border-white/10 bg-[oklch(0.17_0.03_150/0.72)] backdrop-blur-xl")}>
          <Link href="/" className="md:hidden">
            <Logo />
          </Link>
          <div className="flex-1" />
          <Link href="/notifications" className="relative flex size-11 items-center justify-center rounded-full border border-white/15 bg-white/10 backdrop-blur-xl hover:bg-white/15" aria-label="შეტყობინებები">
            <Bell className="size-5" />
            {unread > 0 && (
              <span className="absolute -top-0.5 -right-0.5 flex min-w-5 items-center justify-center rounded-full bg-red-600 px-1 text-[11px] font-semibold text-white">
                {unread > 99 ? "99+" : unread}
              </span>
            )}
          </Link>
          <Link href="/profile" className="flex size-11 items-center justify-center rounded-full border border-white/15 bg-white/10 backdrop-blur-xl hover:bg-white/15 md:hidden" aria-label="პროფილი">
            <UserRound className="size-5" />
          </Link>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 pt-2 pb-32 md:px-8 md:pt-4 md:pb-12">{children}</main>

        {/* Mobile bottom navigation */}
        <nav className="no-print fixed inset-x-2 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-30 rounded-full border border-white/15 bg-black/35 p-1 text-forest-foreground shadow-[0_16px_40px_-12px_oklch(0.05_0.03_150/0.8)] backdrop-blur-2xl md:hidden">
          <div className="grid h-16 grid-cols-5 gap-0.5">
            {!user && Array.from({ length: 5 }).map((_, i) => <span key={i} />)}
            {user && mobileItems.map((n) => {
              const active = isActive(path, n.href);
              // the scanner is the field crew's main door: a raised lime button in the middle
              if (n.href === "/scan")
                return (
                  <Link key={n.href} href={n.href} aria-current={active ? "page" : undefined} className="flex flex-col items-center justify-end gap-0.5 pb-1">
                    <span className="-mt-8 flex size-[60px] items-center justify-center rounded-full bg-lime text-lime-foreground shadow-[0_10px_24px_-8px_oklch(0.2_0.05_145/0.6)] ring-[5px] ring-black/40 transition-transform active:scale-95">
                      <n.icon className="size-7" />
                    </span>
                    <span className={cn("text-xs tracking-tight", active ? "font-semibold text-lime" : "font-medium text-forest-foreground/75")}>{n.short ?? n.label}</span>
                  </Link>
                );
              return (
                <Link
                  key={n.href}
                  href={n.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex flex-col items-center justify-center gap-1 rounded-full text-xs font-medium tracking-tight text-forest-foreground/75 transition-colors",
                    active && "bg-lime font-semibold text-lime-foreground"
                  )}
                >
                  <n.icon className="size-5" />
                  <span className="w-full truncate text-center">{n.short ?? n.label}</span>
                </Link>
              );
            })}
          </div>
        </nav>
      </div>
    </div>
  );
}
