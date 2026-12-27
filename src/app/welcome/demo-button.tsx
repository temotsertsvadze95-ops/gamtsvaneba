"use client";

import { useState, type ReactNode } from "react";
import { Loader2 } from "lucide-react";

/**
 * Opens the demo straight in a role, using the same endpoint as the login page's demo buttons.
 * Expected refusals (demo off, other data in the DB needing confirmation) go to /login, which handles them;
 * a network or server failure stays here and says so.
 */
export function DemoButton({ role, className, children }: { role: "manager" | "employee"; className?: string; children: ReactNode }) {
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  async function open() {
    setBusy(true);
    setFailed(false);
    try {
      const r = await fetch("/api/demo/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ role }) });
      if (r.status >= 500) throw new Error(String(r.status));
      const d = r.ok ? ((await r.json()) as { redirect?: string }) : null;
      window.location.assign(d?.redirect ?? "/login");
    } catch {
      setBusy(false);
      setFailed(true);
    }
  }
  return (
    <span className="relative inline-flex flex-col">
      <button type="button" onClick={open} disabled={busy} aria-busy={busy} className={`${className ?? ""} disabled:cursor-progress disabled:opacity-75`}>
        {busy ? <><span>იხსნება…</span><Loader2 aria-hidden className="size-4 animate-spin motion-reduce:animate-none" /></> : children}
      </button>
      {failed && <span role="alert" className="mt-2 max-w-[28ch] text-sm font-medium">დემო ვერ გაიხსნა. სცადეთ თავიდან ან <a href="/login" className="underline underline-offset-4">შედით ხელით</a>.</span>}
    </span>
  );
}
