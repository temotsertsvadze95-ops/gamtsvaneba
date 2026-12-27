"use client";

import { useEffect, useState } from "react";
import { Smartphone } from "lucide-react";
import { cn } from "@/lib/utils";
import { DemoButton } from "./demo-button";
import s from "./welcome.module.css";

/** Phone only: once the hero (and its demo buttons) scrolls away, a bottom bar opens the field app, the phone side of the demo. */
export function MobileCta() {
  const [show, setShow] = useState(false);
  useEffect(() => {
    // hidden while the hero or the closing banner (each with its own demo buttons) is on screen
    const seen = new Map<Element, boolean>();
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => seen.set(e.target, e.isIntersecting));
      setShow(![...seen.values()].some(Boolean));
    });
    ["top", "start"].forEach((id) => { const el = document.getElementById(id); if (el) io.observe(el); });
    return () => io.disconnect();
  }, []);
  return (
    <div
      inert={!show}
      className={cn(
        s.dark,
        "fixed inset-x-0 bottom-0 z-30 flex flex-col border-t border-white/10 bg-[oklch(0.18_0.03_150/0.97)] px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 transition-[opacity,translate] duration-500 ease-out motion-reduce:transition-none md:hidden",
        show ? "opacity-100" : "pointer-events-none translate-y-full opacity-0",
      )}
    >
      <DemoButton role="employee" className={cn(s.btn, s.btnWhite, s.btnEven, "w-full gap-2")}>
        <Smartphone className="size-4" />საველე აპის ნახვა
      </DemoButton>
    </div>
  );
}
