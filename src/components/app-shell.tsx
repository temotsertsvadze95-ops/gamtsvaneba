"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Bell, ClipboardCheck, ClipboardList, Home, LogOut, Map, QrCode, Repeat, UserRound, ShieldAlert, Trees, User, Users, Leaf, Database,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useEffect, useState } from "react";
import { useUser } from "./user-provider";
import { Logo } from "./logo";
import { ROLE_LABELS, type Role } from "@/lib/constants";

type NavItem = { href: string; label: string; short?: string; icon: React.ComponentType<{ className?: string }>; roles?: Role[]; mobile?: boolean | Role[] };

const NAV: NavItem[] = [
  { href: "/dashboard", label: "მთავარი", icon: Home, mobile: true },
  { href: "/my-tasks", label: "ჩემი დავალებები", short: "ჩემი", icon: ClipboardCheck, roles: ["employee", "manager"], mobile: ["employee"] },
  { href: "/scan", label: "სკანერი", icon: QrCode, mobile: true },
  { href: "/areas", label: "ტერიტორიები", short: "ტერიტორია", icon: Map, mobile: true },
  { href: "/plants", label: "მცენარეები", icon: Trees },
  { href: "/tasks", label: "დავალებები", short: "დავალება", icon: ClipboardList, roles: ["admin", "manager"], mobile: true },
  { href: "/schedules", label: "გრაფიკები", icon: Repeat, roles: ["admin", "manager"] },
  { href: "/issues", label: "პრობლემები", short: "პრობლემა", icon: ShieldAlert, mobile: true },
  { href: "/species", label: "სახეობები", icon: Leaf, roles: ["admin"] },
  { href: "/users", label: "მომხმარებლები", icon: Users, roles: ["admin"] },
  { href: "/admin", label: "ადმინ პანელი", icon: Database, roles: ["admin"] },
];

const onBar = (n: NavItem, role: Role) => n.mobile === true || (Array.isArray(n.mobile) && n.mobile.includes(role));
const allowed = (n: NavItem, role: Role) => !n.roles || n.roles.includes(role);
/** Sections a role can open that are not on the phone bottom bar (listed on /profile on phones). */
export function moreNav(role: Role) {
  return NAV.filter((n) => allowed(n, role) && !onBar(n, role));
}

function isActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(href + "/");
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { user, unread, logout, demoMode } = useUser();
  // employees reach task details from "my tasks", so highlight that tab there
  const path = user?.role === "employee" && pathname.startsWith("/tasks/") ? "/my-tasks" : pathname;
  // the top bar is transparent over the hero, and frosts once content scrolls under it
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const f = () => setScrolled(window.scrollY > 4);
    f();
    window.addEventListener("scroll", f, { passive: true });
    return () => window.removeEventListener("scroll", f);
  }, []);
  // keyboard shortcuts: "/" focuses the page search, "s" opens the scanner, "n" a new task (managers)
  const router = useRouter();
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (e.metaKey || e.ctrlKey || e.altKey || t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) return;
      if (e.key === "/") {
        const search = document.querySelector<HTMLInputElement>('main input[type="search"]');
        if (search) { e.preventDefault(); search.focus(); }
      } else if (e.key === "s") router.push("/scan");
      else if (e.key === "n" && user && user.role !== "employee") router.push("/tasks/new");
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [router, user]);

  const items = NAV.filter((n) => user && allowed(n, user.role));
  // bottom bar: 5 items per role (employee: My tasks; admin/manager: Tasks + Issues)
  const filtered = items.filter((n) => user && onBar(n, user.role));
  // the raised scan button always sits in the middle of the bar
  const scan = filtered.find((n) => n.href === "/scan");
  const rest = filtered.filter((n) => n !== scan);
  const mobileItems = scan ? [...rest.slice(0, Math.floor(rest.length / 2)), scan, ...rest.slice(Math.floor(rest.length / 2))] : filtered;

  return (
    <div className="relative min-h-dvh md:flex">
      <a href="#main" className="no-print sr-only rounded-full bg-lime px-4 py-2 text-sm font-semibold text-lime-foreground focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50">მთავარ შინაარსზე გადასვლა</a>
      {/* the whole app sits on real foliage, dimmed so glass panels and white text stay readable, lit by soft lime glows */}
      <div aria-hidden className="no-print fixed inset-0 -z-10 overflow-hidden">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/photos/leaves-dark.jpg" alt="" className="size-full object-cover opacity-45" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_70%_0%,transparent,oklch(0.17_0.03_152/0.75)_60%),linear-gradient(to_bottom,oklch(0.17_0.03_152/0.55),oklch(0.15_0.03_152/0.9))]" />
        {/* soft blurred lime glows over the leaves */}
        <div className="absolute top-[40%] -right-[10%] size-[34vmax] rounded-full mix-blend-screen bg-[oklch(0.66_0.19_125/0.32)] blur-[120px]" />
        <div className="absolute -bottom-[15%] left-[25%] size-[30vmax] rounded-full mix-blend-screen bg-[oklch(0.6_0.17_130/0.3)] blur-[110px]" />
      </div>
      {/* Desktop sidebar */}
      <aside className="no-print sticky top-3 m-3 mr-0 hidden h-[calc(100dvh-1.5rem)] w-64 shrink-0 flex-col rounded-[1.75rem] border border-hairline bg-[oklch(0.16_0.02_150/0.45)] text-forest-foreground shadow-[inset_0_1px_0_oklch(1_0_0/0.1)] backdrop-blur-2xl md:flex">
        <div className="flex h-20 items-center px-5">
          <Link href="/dashboard">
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
                "flex items-center gap-3 rounded-full border border-transparent px-4 py-2.5 text-sm text-forest-foreground/75 transition-colors hover:bg-white/8 hover:text-forest-foreground",
                isActive(path, n.href) && "border-hairline bg-white/10 font-semibold text-forest-foreground"
              )}
            >
              <n.icon className="size-4" />
              {n.label}
            </Link>
          ))}
        </nav>
        <div className="border-t border-hairline/50 p-3">
          <Link href="/profile" className="flex items-center gap-3 rounded-2xl px-3 py-2 hover:bg-white/10">
            <span className="flex size-9 items-center justify-center rounded-full border border-hairline">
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
            <span className="hidden md:inline">: ნებისმიერს შეუძლია შესვლა ერთი დაჭერით</span>
            {" · "}
            <button onClick={logout} className="px-1 py-2.5 font-medium underline">როლის შეცვლა</button>
          </div>
        )}
        {/* Top bar */}
        <header className={cn("no-print sticky top-0 z-30 flex h-16 items-center gap-2 border-b border-transparent px-4 transition-colors duration-200 md:px-6", scrolled && "border-hairline/50 bg-[oklch(0.14_0.02_150/0.6)] backdrop-blur-xl")}>
          <Link href="/dashboard" className="flex min-h-11 items-center md:hidden">
            <Logo />
          </Link>
          <div className="flex-1" />
          <Link href="/notifications" className="relative flex size-11 items-center justify-center rounded-full border border-hairline bg-white/5 backdrop-blur-xl hover:bg-white/12" aria-label="შეტყობინებები">
            <Bell className="size-5" />
            {unread > 0 && (
              <span className="absolute -top-0.5 -right-0.5 flex min-w-5 items-center justify-center rounded-full bg-primary px-1 text-[11px] font-bold text-primary-foreground ring-2 ring-background">
                {unread > 99 ? "99+" : unread}
              </span>
            )}
          </Link>
          <Link href="/profile" className="flex size-11 items-center justify-center rounded-full border border-hairline bg-white/5 backdrop-blur-xl hover:bg-white/12 md:hidden" aria-label="პროფილი">
            <UserRound className="size-5" />
          </Link>
        </header>

        <main id="main" tabIndex={-1} className="mx-auto w-full max-w-6xl flex-1 px-4 pt-2 pb-[calc(8rem+env(safe-area-inset-bottom))] outline-none md:px-8 md:pt-4 md:pb-12">{children}</main>

        {/* Mobile bottom navigation */}
        <nav className="no-print fixed inset-x-2 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-30 rounded-[1.75rem] border border-hairline bg-[oklch(0.14_0.02_150/0.55)] p-1 text-forest-foreground shadow-[0_16px_40px_-12px_oklch(0.05_0.03_150/0.8)] backdrop-blur-2xl md:hidden">
          <div className="grid h-16 grid-cols-5 gap-0.5">
            {!user && Array.from({ length: 5 }).map((_, i) => <span key={i} />)}
            {user && mobileItems.map((n) => {
              const active = isActive(path, n.href);
              // the scanner is the field crew's main door: a raised white shutter in the middle
              if (n.href === "/scan")
                return (
                  <Link key={n.href} href={n.href} aria-current={active ? "page" : undefined} className="flex flex-col items-center justify-end gap-0.5 pb-1">
                    <span className="-mt-8 flex size-[60px] items-center justify-center rounded-full border-[3px] border-[oklch(0.14_0.02_150)] bg-foreground text-forest shadow-[0_0_0_1.5px_var(--hairline),0_12px_28px_-10px_oklch(0.04_0.02_150/0.9)] transition-transform active:scale-95">
                      <n.icon className="size-7" />
                    </span>
                    <span className={cn("text-[11px] tracking-tight", active ? "font-semibold text-forest-foreground" : "font-medium text-forest-foreground/75")}>{n.short ?? n.label}</span>
                  </Link>
                );
              return (
                <Link
                  key={n.href}
                  href={n.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex min-w-0 flex-col items-center justify-center gap-1 rounded-[1.4rem] text-[11px] font-medium tracking-[-0.03em] text-forest-foreground/75 transition-colors",
                    active && "border border-hairline bg-white/10 font-semibold text-forest-foreground"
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
