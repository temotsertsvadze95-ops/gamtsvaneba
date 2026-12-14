"use client";
import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { Map, TreeDeciduous } from "lucide-react";
import { useApi } from "@/hooks/use-api";
import { Field, PageHeader, Spinner } from "@/components/common";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { NativeSelect } from "@/components/ui/native-select";
import { Button } from "@/components/ui/button";
import { AssigneeSelect } from "@/components/assignee-select";
import { api } from "@/lib/fetcher";
import { HEALTH_LABELS, PRIORITIES, PRIORITY_LABELS, TASK_TYPES, TASK_TYPE_LABELS, type Priority, type TargetType, type TaskType } from "@/lib/constants";
import { toInputDate } from "@/lib/format";
import type { AreaDTO, PlantDTO, TaskDTO } from "@/lib/types";
import { cn } from "@/lib/utils";

export default function NewTaskPage() {
  const sp = useSearchParams();
  const router = useRouter();
  const presetPlant = sp.get("plantId");
  const [f, setF] = useState({
    targetType: (presetPlant ? "plant" : "area") as TargetType,
    areaId: sp.get("areaId") ?? "",
    plantId: presetPlant ?? "",
    type: "watering" as TaskType,
    title: "",
    priority: "medium" as Priority,
    dueDate: toInputDate(new Date()),
    assigneeId: "",
    notes: "",
  });
  const [busy, setBusy] = useState(false);
  const areas = useApi<{ areas: AreaDTO[] }>("/api/areas");
  const preset = useApi<{ plant: PlantDTO }>(presetPlant ? `/api/plants/${presetPlant}` : null);
  const plants = useApi<{ plants: PlantDTO[] }>(f.targetType === "plant" && f.areaId ? `/api/plants?areaId=${f.areaId}&limit=1000` : null);

  // when arriving from a plant page, preselect its area
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (preset.data) setF((s) => ({ ...s, areaId: preset.data!.plant.areaId }));
  }, [preset.data]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await api<{ task: TaskDTO }>("/api/tasks", {
        json: {
          targetType: f.targetType,
          areaId: f.targetType === "area" ? f.areaId : undefined,
          plantId: f.targetType === "plant" ? f.plantId : null,
          type: f.type,
          title: f.title || undefined,
          priority: f.priority,
          dueDate: f.dueDate,
          assigneeId: f.assigneeId || null,
          notes: f.notes || undefined,
        },
      });
      toast.success("დავალება შეიქმნა");
      router.push(`/tasks/${res.task._id}`);
    } catch (err) {
      toast.error((err as Error).message);
      setBusy(false);
    }
  }

  return (
    <>
      <PageHeader title="ახალი დავალება" back="/tasks" />
      <form onSubmit={submit}>
        <Card>
          <CardContent className="grid gap-4 md:grid-cols-2">
            <Field label="ობიექტი" className="md:col-span-2">
              <div className="grid grid-cols-2 gap-2">
                {([["area", "მთელი ტერიტორია", Map], ["plant", "კონკრეტული მცენარე", TreeDeciduous]] as const).map(([k, label, Icon]) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setF({ ...f, targetType: k })}
                    className={cn("flex items-center justify-center gap-2 rounded-lg border p-3 text-sm", f.targetType === k ? "border-primary bg-accent font-medium" : "hover:bg-accent/50")}
                  >
                    <Icon className="size-4" /> {label}
                  </button>
                ))}
              </div>
            </Field>
            <Field label="ტერიტორია">
              <NativeSelect required value={f.areaId} onChange={(e) => setF({ ...f, areaId: e.target.value, plantId: "" })}>
                <option value="">— აირჩიეთ —</option>
                {areas.data?.areas.map((a) => <option key={a._id} value={a._id}>{a.name} ({a.code})</option>)}
              </NativeSelect>
            </Field>
            {f.targetType === "plant" ? (
              <Field label="მცენარე">
                <NativeSelect required value={f.plantId} onChange={(e) => setF({ ...f, plantId: e.target.value })} disabled={!f.areaId}>
                  <option value="">— აირჩიეთ —</option>
                  {plants.data?.plants.map((p) => <option key={p._id} value={p._id}>{p.tagId} · {p.species?.name} · {HEALTH_LABELS[p.health]}</option>)}
                </NativeSelect>
              </Field>
            ) : <div className="hidden md:block" />}
            <Field label="სამუშაოს ტიპი">
              <NativeSelect value={f.type} onChange={(e) => setF({ ...f, type: e.target.value as TaskType })}>
                {TASK_TYPES.map((t) => <option key={t} value={t}>{TASK_TYPE_LABELS[t]}</option>)}
              </NativeSelect>
            </Field>
            <Field label="სათაური (არასავალდებულო)" hint="ცარიელის შემთხვევაში შეიქმნება ავტომატურად">
              <Input value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} />
            </Field>
            <Field label="შესრულების ვადა">
              <Input type="date" required value={f.dueDate} onChange={(e) => setF({ ...f, dueDate: e.target.value })} />
            </Field>
            <Field label="პრიორიტეტი">
              <NativeSelect value={f.priority} onChange={(e) => setF({ ...f, priority: e.target.value as Priority })}>
                {PRIORITIES.map((p) => <option key={p} value={p}>{PRIORITY_LABELS[p]}</option>)}
              </NativeSelect>
            </Field>
            <Field label="შემსრულებელი" className="md:col-span-2">
              <AssigneeSelect value={f.assigneeId} onChange={(assigneeId) => setF({ ...f, assigneeId })} />
            </Field>
            <Field label="ინსტრუქცია / შენიშვნა" className="md:col-span-2">
              <Textarea value={f.notes} onChange={(e) => setF({ ...f, notes: e.target.value })} />
            </Field>
            <div className="flex gap-2 md:col-span-2">
              <Button type="submit" disabled={busy}>{busy && <Spinner />} შექმნა</Button>
              <Button type="button" variant="outline" onClick={() => router.back()}>გაუქმება</Button>
            </div>
          </CardContent>
        </Card>
      </form>
    </>
  );
}
