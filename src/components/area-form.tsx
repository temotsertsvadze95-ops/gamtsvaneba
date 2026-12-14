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
import { useUser } from "./user-provider";
import { useApi } from "@/hooks/use-api";
import { api } from "@/lib/fetcher";
import { AREA_TYPES, AREA_TYPE_LABELS, type AreaType } from "@/lib/constants";
import type { AreaDTO, GeoPoint, UserDTO } from "@/lib/types";

export function AreaForm({ area }: { area?: AreaDTO }) {
  const router = useRouter();
  const { isAdmin } = useUser();
  const managers = useApi<{ users: UserDTO[] }>(isAdmin ? "/api/users?role=manager&active=1" : null);
  const [busy, setBusy] = useState(false);
  const [f, setF] = useState({
    name: area?.name ?? "",
    type: (area?.type ?? "park") as AreaType,
    address: area?.address ?? "",
    description: area?.description ?? "",
    sizeSqm: area?.sizeSqm?.toString() ?? "",
    location: (area?.location ?? null) as GeoPoint | null,
    managerIds: area?.managerIds ?? [],
  });

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const body = {
        name: f.name,
        type: f.type,
        address: f.address,
        description: f.description,
        sizeSqm: f.sizeSqm ? Number(f.sizeSqm) : null,
        location: f.location,
        ...(isAdmin ? { managerIds: f.managerIds } : {}),
      };
      const res = area
        ? await api<{ area: AreaDTO }>(`/api/areas/${area._id}`, { method: "PATCH", json: body })
        : await api<{ area: AreaDTO }>("/api/areas", { json: body });
      toast.success("შენახულია");
      router.push(`/areas/${res.area._id}`);
    } catch (err) {
      toast.error((err as Error).message);
      setBusy(false);
    }
  }

  const toggleManager = (id: string) =>
    setF((s) => ({ ...s, managerIds: s.managerIds.includes(id) ? s.managerIds.filter((m) => m !== id) : [...s.managerIds, id] }));

  return (
    <form onSubmit={submit}>
      <Card>
        <CardContent className="grid gap-4 md:grid-cols-2">
          <Field label="დასახელება" className="md:col-span-2">
            <Input required minLength={2} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} placeholder="მაგ. ვაკის პარკი" />
          </Field>
          <Field label="ტიპი">
            <NativeSelect value={f.type} onChange={(e) => setF({ ...f, type: e.target.value as AreaType })}>
              {AREA_TYPES.map((t) => <option key={t} value={t}>{AREA_TYPE_LABELS[t]}</option>)}
            </NativeSelect>
          </Field>
          <Field label="ფართობი (მ²)">
            <Input type="number" min={0} value={f.sizeSqm} onChange={(e) => setF({ ...f, sizeSqm: e.target.value })} />
          </Field>
          <Field label="მისამართი" className="md:col-span-2">
            <Input value={f.address} onChange={(e) => setF({ ...f, address: e.target.value })} placeholder="ქალაქი, ქუჩა" />
          </Field>
          <Field label="მდებარეობა რუკაზე" className="md:col-span-2">
            <LocationPicker value={f.location} onChange={(location) => setF({ ...f, location })} />
          </Field>
          <Field label="აღწერა" className="md:col-span-2">
            <Textarea value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} />
          </Field>
          {isAdmin && (
            <Field label="პასუხისმგებელი მენეჯერები" className="md:col-span-2">
              <div className="flex flex-wrap gap-2">
                {managers.data?.users.length ? (
                  managers.data.users.map((m) => (
                    <button
                      type="button"
                      key={m._id}
                      onClick={() => toggleManager(m._id)}
                      className={`rounded-full border px-3 py-1 text-sm ${f.managerIds.includes(m._id) ? "border-primary bg-primary text-primary-foreground" : "hover:bg-accent"}`}
                    >
                      {m.name}
                    </button>
                  ))
                ) : (
                  <span className="text-sm text-muted-foreground">მენეჯერები ჯერ არ არის დამატებული</span>
                )}
              </div>
            </Field>
          )}
          <div className="flex gap-2 md:col-span-2">
            <Button type="submit" disabled={busy}>{busy && <Spinner />} შენახვა</Button>
            <Button type="button" variant="outline" onClick={() => router.back()}>გაუქმება</Button>
          </div>
        </CardContent>
      </Card>
    </form>
  );
}
