"use client";
import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { Download } from "lucide-react";
import { Button } from "@/components/ui/button";

export function plantQrUrl(tagId: string) {
  const origin = typeof window !== "undefined" ? window.location.origin : "";
  return `${origin}/plants/${encodeURIComponent(tagId)}`;
}

export function useQrDataUrl(text: string | null, size = 256) {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    if (!text) return;
    let alive = true;
    QRCode.toDataURL(text, { width: size, margin: 1, errorCorrectionLevel: "M" }).then((u) => alive && setUrl(u));
    return () => {
      alive = false;
    };
  }, [text, size]);
  return url;
}

export function QrImage({ tagId, size = 160, className }: { tagId: string; size?: number; className?: string }) {
  const url = useQrDataUrl(plantQrUrl(tagId), size * 2);
  return url ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={url} width={size} height={size} alt={`QR ${tagId}`} className={className} />
  ) : (
    <div style={{ width: size, height: size }} className="animate-pulse rounded bg-muted" />
  );
}

export function QrDownload({ tagId }: { tagId: string }) {
  const url = useQrDataUrl(plantQrUrl(tagId), 600);
  return (
    <Button variant="outline" size="sm" asChild disabled={!url}>
      <a href={url ?? "#"} download={`${tagId}.png`}>
        <Download /> PNG
      </a>
    </Button>
  );
}
