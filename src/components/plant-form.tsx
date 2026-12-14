"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { NativeSelect } from "@/components/ui/native-select";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Field, Spinner } from "./common";
import { LocationPicker } from "./map";
import { useApi } from "@/hooks/use-api";
import { api } from "@/lib/fetcher";
import { HEALTH_LABELS, HEALTH_STATUSES, PLANT_KIND_LABELS, type HealthStatus } from "@/lib/constants";
import { toInputDate } from "@/lib/format";
import type { AreaDTO, GeoPoint, PlantDTO, SpeciesDTO } from "@/lib/types";

export function PlantForm({ plant, defaultAreaId }: { plant?: PlantDTO; defaultAreaId?: string }) {
  const router = useRouter();
  const areas = useApi<{ areas: AreaDTO[] }>("/api/areas");
  const species = useApi<{ species: SpeciesDTO[] }>("/api/species");
  const [busy, setBusy] = useState(false);
  const [f, setF] = useState({
    areaId: plant?.areaId ?? defaultAreaId ?? "",
    speciesId: plant?.speciesId ?? "",
    plantedAt: toInputDate(plant?.plantedAt),
    health: (plant?.health ?? "healthy") as HealthStatus,
    location: (plant?.location ?? null) as GeoPoint | null,
    notes: plant?.notes ?? "",
  });
  const selectedArea = areas.data?.areas.find((a) => a._id === f.areaId);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const body = { ...f, plantedAt: f.plantedAt || null };
      const res = plant
        ? await api<{ plant: PlantDTO }>(`/api/plants/${plant._id}`, { method: "PATCH", json: body })
        : await api<{ plant: PlantDTO }>("/api/plants", { json: body });
      toast.success(plant ? "შენახულია" : `დარეგისტრირდა: ${res.plant.tagId}`);
      router.push(`/plants/${res.plant._id}`);
    } catch (err) {
      toast.error((err as Error).message);
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit}>
      <Card>
        <CardContent className="grid gap-4 md:grid-cols-2">
          <Field label="ტერიტორია">
            <NativeSelect required value={f.areaId} onChange={(e) => setF({ ...f, areaId: e.target.value })}>
              <option value="">— აირჩიეთ —</option>
              {areas.data?.areas.map((a) => <option key={a._id} value={a._id}>{a.name} ({a.code})</option>)}
            </NativeSelect>
          </Field>
          <Field label="სახეობა" hint={species.data && !species.data.species.length ? "ჯერ დაამატეთ სახეობები კატალოგში" : undefined}>
            <NativeSelect required value={f.speciesId} onChange={(e) => setF({ ...f, speciesId: e.target.value })}>
              <option value="">— აირჩიეთ —</option>
              {species.data?.species.map((s) => (
                <option key={s._id} value={s._id}>{s.name}{s.latinName ? ` (${s.latinName})` : ""} · {PLANT_KIND_LABELS[s.kind]}</option>
              ))}
            </NativeSelect>
          </Field>
          <Field label="დარგვის თარიღი">
            <Input type="date" value={f.plantedAt} onChange={(e) => setF({ ...f, plantedAt: e.target.value })} />
          </Field>
          <Field label="მდგომარეობა">
            <NativeSelect value={f.health} onChange={(e) => setF({ ...f, health: e.target.value as HealthStatus })}>
              {HEALTH_STATUSES.map((h) => <option key={h} value={h}>{HEALTH_LABELS[h]}</option>)}
            </NativeSelect>
          </Field>
          <Field label="ზუსტი მდებარეობა (არასავალდებულო)" className="md:col-span-2">
            <LocationPicker
              value={f.location}
              onChange={(location) => setF({ ...f, location })}
              context={selectedArea?.location ? [{ id: "area", ...selectedArea.location, label: selectedArea.name, color: "#94a3b8" }] : []}
            />
          </Field>
          <Field label="შენიშვნა" className="md:col-span-2">
            <Textarea value={f.notes} onChange={(e) => setF({ ...f, notes: e.target.value })} />
          </Field>
          <div className="flex gap-2 md:col-span-2">
            <Button type="submit" disabled={busy}>{busy && <Spinner />} შენახვა</Button>
            <Button type="button" variant="outline" onClick={() => router.back()}>გაუქმება</Button>
          </div>
        </CardContent>
      </Card>
    </form>
  );
}
