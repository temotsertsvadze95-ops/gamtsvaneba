"use client";
import { useEffect, useRef, useState } from "react";
import type { Html5Qrcode } from "html5-qrcode";
import { CameraOff } from "lucide-react";

/** Camera QR scanner (rear camera). Calls onResult once per distinct code. */
export default function QrScanner({ onResult }: { onResult: (text: string) => void }) {
  const ref = useRef<Html5Qrcode | null>(null);
  const last = useRef<string>("");
  const cb = useRef(onResult);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    cb.current = onResult;
  }, [onResult]);

  useEffect(() => {
    let stopped = false;
    (async () => {
      const { Html5Qrcode } = await import("html5-qrcode");
      if (stopped) return;
      const scanner = new Html5Qrcode("qr-reader", { verbose: false });
      ref.current = scanner;
      try {
        await scanner.start(
          { facingMode: "environment" },
          { fps: 10, qrbox: (w, h) => { const s = Math.floor(Math.min(w, h) * 0.7); return { width: s, height: s }; } },
          (text) => {
            if (text === last.current) return;
            last.current = text;
            cb.current(text);
          },
          () => {}
        );
      } catch (e) {
        setErr(String((e as Error)?.message ?? e).includes("Permission") ? "კამერაზე წვდომა უარყოფილია" : "კამერის ჩართვა ვერ მოხერხდა");
      }
    })();
    return () => {
      stopped = true;
      const s = ref.current;
      if (s?.isScanning) s.stop().then(() => s.clear()).catch(() => {});
    };
  }, []);

  return (
    <div className="overflow-hidden rounded-xl border bg-black">
      {err ? (
        <div className="flex aspect-square flex-col items-center justify-center gap-2 p-6 text-center text-sm text-white/80">
          <CameraOff className="size-8" /> {err}
          <span className="text-xs text-white/60">გამოიყენეთ ქვემოთ მოცემული ხელით ძებნა</span>
        </div>
      ) : (
        <div id="qr-reader" className="aspect-square w-full [&_video]:!h-full [&_video]:object-cover" />
      )}
    </div>
  );
}
