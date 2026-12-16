"use client";
import { useCallback, useState } from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { Camera, Search } from "lucide-react";
import { PageHeader, Spinner } from "@/components/common";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { api } from "@/lib/fetcher";

const QrScanner = dynamic(() => import("@/components/qr-scanner"), { ssr: false, loading: () => <Skeleton className="aspect-square w-full" /> });

/** Extract a tag id from a scanned QR (URL like https://host/plants/T-00001) or a typed code */
function parseTag(text: string): string {
  const t = text.trim();
  const m = t.match(/\/plants\/([^/?#]+)/);
  if (m) return decodeURIComponent(m[1]);
  // "8", "00008", "T8", "t-0008" → "T-00008" (digits are easy on a Georgian keyboard; a Latin T is not)
  const n = t.match(/^(?:T\s*-?\s*)?(\d+)$/i);
  if (n) return `T-${n[1].padStart(5, "0")}`;
  return t.toUpperCase();
}

export default function ScanPage() {
  const router = useRouter();
  const [camera, setCamera] = useState(false);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [notFound, setNotFound] = useState("");

  const lookup = useCallback(async (raw: string) => {
    const tag = parseTag(raw);
    if (!tag) return;
    setBusy(true);
    setNotFound("");
    try {
      const d = await api<{ plant: { _id: string; tagId: string } }>(`/api/plants/${encodeURIComponent(tag)}`);
      if (navigator.vibrate) navigator.vibrate(60);
      router.push(`/plants/${d.plant._id}`);
    } catch {
      setNotFound(tag);
      setBusy(false);
    }
  }, [router]);

  return (
    <>
      <PageHeader title="QR სკანერი" description="დაასკანერეთ ხის ეტიკეტი ან შეიყვანეთ ID ხელით" />
      <div className="mx-auto max-w-md space-y-4">
        {camera ? (
          <QrScanner onResult={lookup} />
        ) : (
          <button onClick={() => setCamera(true)} className="flex aspect-square w-full flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed bg-card text-muted-foreground hover:bg-accent/40">
            <Camera className="size-12" />
            <span className="font-medium text-foreground">კამერის ჩართვა</span>
            <span className="text-xs">საჭიროა კამერაზე წვდომის ნებართვა</span>
          </button>
        )}
        <Card>
          <CardContent>
            <form onSubmit={(e) => { e.preventDefault(); void lookup(code); }} className="space-y-1.5">
              <Label htmlFor="tag">მცენარის ნომერი</Label>
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center font-mono text-muted-foreground">T-</span>
                  <Input
                    id="tag"
                    value={code}
                    onChange={(e) => { setCode(e.target.value); setNotFound(""); }}
                    inputMode="numeric"
                    autoComplete="off"
                    placeholder="00001"
                    aria-invalid={!!notFound}
                    aria-describedby="tag-hint"
                    className="pl-8 font-mono"
                  />
                </div>
                <Button type="submit" disabled={busy || !code.trim()}>{busy ? <Spinner /> : <Search />} ძებნა</Button>
              </div>
              <p id="tag-hint" role={notFound ? "alert" : undefined} className={notFound ? "text-sm font-medium text-red-700" : "text-sm text-muted-foreground"}>
                {notFound ? `მცენარე ${notFound} ვერ მოიძებნა — შეამოწმეთ ეტიკეტის ნომერი` : "შეიყვანეთ მხოლოდ ციფრები, მაგ. 8 ან 00008"}
              </p>
            </form>
          </CardContent>
        </Card>
      </div>
    </>
  );
}
