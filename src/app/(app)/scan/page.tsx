"use client";
import { useCallback, useState } from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { Camera, Search } from "lucide-react";
import { toast } from "sonner";
import { PageHeader, Spinner } from "@/components/common";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { api } from "@/lib/fetcher";

const QrScanner = dynamic(() => import("@/components/qr-scanner"), { ssr: false, loading: () => <Skeleton className="aspect-square w-full" /> });

/** Extract a tag id from a scanned QR (URL like https://host/plants/T-00001) or a typed code */
function parseTag(text: string): string {
  const t = text.trim();
  const m = t.match(/\/plants\/([^/?#]+)/);
  if (m) return decodeURIComponent(m[1]);
  return t.toUpperCase().replace(/^T(\d)/, "T-$1");
}

export default function ScanPage() {
  const router = useRouter();
  const [camera, setCamera] = useState(false);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);

  const lookup = useCallback(async (raw: string) => {
    const tag = parseTag(raw);
    if (!tag) return;
    setBusy(true);
    try {
      const d = await api<{ plant: { _id: string; tagId: string } }>(`/api/plants/${encodeURIComponent(tag)}`);
      if (navigator.vibrate) navigator.vibrate(60);
      router.push(`/plants/${d.plant._id}`);
    } catch {
      toast.error(`მცენარე "${tag}" ვერ მოიძებნა`);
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
            <form onSubmit={(e) => { e.preventDefault(); void lookup(code); }} className="flex gap-2">
              <Input value={code} onChange={(e) => setCode(e.target.value)} placeholder="T-00001" className="font-mono uppercase" autoCapitalize="characters" />
              <Button type="submit" disabled={busy || !code.trim()}>{busy ? <Spinner /> : <Search />} ძებნა</Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </>
  );
}
