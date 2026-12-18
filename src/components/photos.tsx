"use client";
import { useRef, useState } from "react";
import { Camera, X } from "lucide-react";
import { toast } from "sonner";
import { uploadPhoto } from "@/lib/image";
import { Button } from "@/components/ui/button";
import { Spinner } from "./common";

export function photoUrl(id: string) {
  // ?v bumps browsers past the year-long immutable cache after demo photos are regraded
  return `/api/photos/${id}?v=3`;
}

/** Take/upload photos; uploads immediately to GridFS and reports ids */
export function PhotoPicker({ id, value, onChange, max = 5, label = "ფოტოს დამატება", primary = false }: {
  id?: string; value: string[]; onChange: (ids: string[]) => void; max?: number; label?: string; primary?: boolean;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(0);

  async function onFiles(files: FileList | null) {
    if (!files?.length) return;
    const list = Array.from(files).slice(0, max - value.length);
    setBusy(list.length);
    const ids = [...value];
    for (const f of list) {
      try {
        ids.push(await uploadPhoto(f));
        onChange([...ids]);
      } catch (e) {
        toast.error((e as Error).message);
      } finally {
        setBusy((b) => b - 1);
      }
    }
    if (input.current) input.current.value = "";
  }

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-2">
        {value.map((id) => (
          <div key={id} className="relative size-20 overflow-hidden rounded-lg border">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={photoUrl(id)} alt="" className="size-full object-cover" />
            <button
              type="button"
              onClick={() => onChange(value.filter((v) => v !== id))}
              className="absolute top-1 right-1 flex size-8 items-center justify-center rounded-full bg-black/70 text-white after:absolute after:-inset-1.5"
              aria-label="ფოტოს წაშლა"
            >
              <X className="size-4" />
            </button>
          </div>
        ))}
        {Array.from({ length: busy }).map((_, i) => (
          <div key={`b${i}`} className="flex size-20 items-center justify-center rounded-lg border bg-muted">
            <Spinner />
          </div>
        ))}
      </div>
      {value.length < max && (
        <Button id={id} type="button" variant={primary ? "default" : "outline"} size="lg" className={primary ? undefined : "border-primary/50"} onClick={() => input.current?.click()} disabled={busy > 0}>
          <Camera /> {label}
        </Button>
      )}
      <input
        ref={input}
        type="file"
        accept="image/*"
        capture="environment"
        multiple
        className="hidden"
        onChange={(e) => onFiles(e.target.files)}
      />
    </div>
  );
}

export function PhotoGallery({ ids }: { ids: string[] }) {
  if (!ids?.length) return null;
  return (
    <div className="flex flex-wrap gap-2">
      {ids.map((id) => (
        <a key={id} href={photoUrl(id)} target="_blank" rel="noreferrer" className="block size-24 overflow-hidden rounded-lg border">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={photoUrl(id)} alt="ფოტო" className="size-full object-cover" loading="lazy" />
        </a>
      ))}
    </div>
  );
}
