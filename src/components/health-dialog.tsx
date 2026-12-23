"use client";
import { useState } from "react";
import { HeartPulse } from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Field, Spinner } from "./common";
import { PhotoPicker } from "./photos";
import { api } from "@/lib/fetcher";
import { HEALTH_BADGE, HEALTH_HINTS, HEALTH_LABELS, HEALTH_STATUSES, type HealthStatus } from "@/lib/constants";
import { badgeVariants } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

export function HealthDialog({ plantId, current, onDone }: { plantId: string; current: HealthStatus; onDone: () => void }) {
  const [open, setOpen] = useState(false);
  const [status, setStatus] = useState<HealthStatus>(current);
  const [note, setNote] = useState("");
  const [photos, setPhotos] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);

  async function submit() {
    setBusy(true);
    try {
      await api(`/api/plants/${plantId}/health`, { json: { status, note: note || undefined, photoId: photos[0] ?? null } });
      toast.success("მდგომარეობა განახლდა");
      setOpen(false);
      setNote("");
      setPhotos([]);
      onDone();
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button><HeartPulse /> მდგომარეობის განახლება</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>მცენარის მდგომარეობა</DialogTitle>
          <DialogDescription>ჩანაწერი დაემატება ჯანმრთელობის ისტორიას.</DialogDescription>
        </DialogHeader>
        <div className="grid grid-cols-2 gap-2">
          {HEALTH_STATUSES.map((h) => (
            <button
              key={h}
              type="button"
              onClick={() => setStatus(h)}
              aria-pressed={status === h}
              className={cn(badgeVariants({ variant: HEALTH_BADGE[h] }), "h-11 rounded-lg text-sm", status === h && "ring-2 ring-ring ring-offset-2")}
            >
              {HEALTH_LABELS[h]}
            </button>
          ))}
        </div>
        <p className="-mt-1 text-sm text-muted-foreground">{HEALTH_HINTS[status]}</p>
        <Field label="შენიშვნა">
          <Textarea value={note} onChange={(e) => setNote(e.target.value)} placeholder="რა შენიშნეთ?" />
        </Field>
        <PhotoPicker value={photos} onChange={setPhotos} max={1} />
        <DialogFooter>
          <Button onClick={submit} disabled={busy}>{busy && <Spinner />} შენახვა</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
