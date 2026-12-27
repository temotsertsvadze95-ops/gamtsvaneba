"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Menu, X } from "lucide-react";
import { cn } from "@/lib/utils";
import s from "./welcome.module.css";

/** Phone only: the header's section links and sign-in, behind a menu button. */
export function MobileMenu({ links }: { links: [string, string][] }) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);
  return (
    <div className="md:hidden">
      <button
        type="button"
        aria-expanded={open}
        aria-controls="welcome-menu"
        aria-label={open ? "მენიუს დახურვა" : "მენიუ"}
        onClick={() => setOpen((o) => !o)}
        className="flex size-11 items-center justify-center rounded-full text-[var(--lp-ink)]"
      >
        {open ? <X className="size-5" /> : <Menu className="size-5" />}
      </button>
      <nav
        id="welcome-menu"
        hidden={!open}
        aria-label="გვერდის ნაწილები"
        className={cn(s.dark, s.fade, "absolute inset-x-0 top-[calc(100%+0.5rem)] rounded-3xl border border-white/15 bg-[oklch(0.2_0.03_150/0.96)] p-2 shadow-[0_24px_48px_-20px_oklch(0.1_0.02_150/0.8)]")}
      >
        {links.map(([h, t]) => (
          <a key={h} href={h} onClick={() => setOpen(false)} className="flex min-h-12 items-center rounded-2xl px-4 text-[var(--lp-ink)] hover:bg-white/10">{t}</a>
        ))}
        <Link href="/login" className="flex min-h-12 items-center rounded-2xl border-t border-white/10 px-4 text-[var(--lp-ink-soft)] hover:bg-white/10">შესვლა</Link>
      </nav>
    </div>
  );
}
