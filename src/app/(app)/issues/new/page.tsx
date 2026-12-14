"use client";
import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { useApi } from "@/hooks/use-api";
import { useUser } from "@/components/user-provider";
import { Field, PageHeader, Spinner } from "@/components/common";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { NativeSelect } from "@/components/ui/native-select";
import { PhotoPicker } from "@/components/photos";
import { api } from "@/lib/fetcher";
import type { AreaDTO, PlantDTO } from "@/lib/types";

export default function NewIssuePage() {
  const sp = useSearchParams();
  const router = useRouter();
  const { user } = useUser();
  const plantId = sp.get("plantId");
  const plant = useApi<{ plant: PlantDTO; area: { name: string } }>(plantId ? `/api/plants/${plantId}` : null);
  const areas = useApi<{ areas: AreaDTO[] }>(plantId ? null : `/api/areas${user?.role !== "admin" ? "?all=1" : ""}`);
  const [areaId, setAreaId] = useState(sp.get("areaId") ?? "");
  const [description, setDescription] = useState("");
  const [photos, setPhotos] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      await api("/api/issues", { json: { plantId: plantId ?? null, areaId: plantId ? undefined : areaId, description, photoIds: photos } });
      toast.success("შეტყობინება გაიგზავნა მენეჯერთან");
      router.push(plantId ? `/plants/${plantId}` : "/issues");
    } catch (err) {
      toast.error((err as Error).message);
      setBusy(false);
    }
  }

  return (
    <>
      <PageHeader title="პრობლემის შეტყობინება" description="მაგ. მოტეხილი ტოტი, დაზიანებული ხე, გაუმართავი სარწყავი" back={plantId ? `/plants/${plantId}` : "/issues"} />
      <form onSubmit={submit}>
        <Card>
          <CardContent className="space-y-4">
            {plantId ? (
              <p className="text-sm">მცენარე: <b className="font-mono">{plant.data?.plant.tagId ?? "…"}</b> · {plant.data?.area.name}</p>
            ) : (
              <Field label="ტერიტორია">
                <NativeSelect required value={areaId} onChange={(e) => setAreaId(e.target.value)}>
                  <option value="">— აირჩიეთ —</option>
                  {areas.data?.areas.map((a) => <option key={a._id} value={a._id}>{a.name}</option>)}
                </NativeSelect>
              </Field>
            )}
            <Field label="აღწერა">
              <Textarea required minLength={3} rows={4} value={description} onChange={(e) => setDescription(e.target.value)} />
            </Field>
            <Field label="ფოტოები">
              <PhotoPicker value={photos} onChange={setPhotos} max={5} />
            </Field>
            <Button type="submit" size="lg" disabled={busy}>{busy && <Spinner />} გაგზავნა</Button>
          </CardContent>
        </Card>
      </form>
    </>
  );
}
