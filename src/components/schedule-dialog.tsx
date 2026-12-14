"use client";
import { useState } from "react";
import { Repeat } from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { Field, Spinner } from "./common";
import { AssigneeSelect } from "./assignee-select";
import { api } from "@/lib/fetcher";
import { PRIORITIES, PRIORITY_LABELS, SPECIES_INTERVAL_FIELDS, TASK_TYPES, TASK_TYPE_LABELS, type Priority, type TaskType } from "@/lib/constants";
import { toInputDate } from "@/lib/format";
import type { SpeciesDTO } from "@/lib/types";

/** Create a recurring maintenance schedule for an area or a single plant */
export function ScheduleDialog({ areaId, plantId, species, onCreated, trigger }: {
  areaId?: string; plantId?: string; species?: SpeciesDTO | null; onCreated?: () => void; trigger?: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const defaultInterval = (t: TaskType) => {
    const field = SPECIES_INTERVAL_FIELDS[t] as keyof SpeciesDTO | undefined;
    const v = field && species ? (species[field] as number | null | undefined) : null;
    return v ? String(v) : t === "watering" ? "7" : "30";
  };
  const [f, setF] = useState({ taskType: "watering" as TaskType, intervalDays: defaultInterval("watering"), firstDueAt: toInputDate(new Date()), assigneeId: "", priority: "medium" as Priority, notes: "" });

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      await api("/api/schedules", {
        json: {
          targetType: plantId ? "plant" : "area",
          areaId,
          plantId: plantId ?? null,
          taskType: f.taskType,
          intervalDays: Number(f.intervalDays),
          firstDueAt: f.firstDueAt,
          assigneeId: f.assigneeId || null,
          priority: f.priority,
          notes: f.notes || undefined,
        },
      });
      toast.success("გრაფიკი შეიქმნა — პირველი დავალება დაემატა");
      setOpen(false);
      onCreated?.();
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger ?? <Button variant="outline"><Repeat /> გრაფიკი</Button>}</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>განმეორებადი მოვლა</DialogTitle>
          <DialogDescription>{plantId ? "ამ მცენარისთვის" : "მთელი ტერიტორიისთვის"} — დავალება ავტომატურად შეიქმნება ყოველი შესრულების შემდეგ.</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="grid gap-3 sm:grid-cols-2">
          <Field label="სამუშაო">
            <NativeSelect value={f.taskType} onChange={(e) => { const t = e.target.value as TaskType; setF({ ...f, taskType: t, intervalDays: defaultInterval(t) }); }}>
              {TASK_TYPES.filter((t) => t !== "replacement").map((t) => <option key={t} value={t}>{TASK_TYPE_LABELS[t]}</option>)}
            </NativeSelect>
          </Field>
          <Field label="ყოველ N დღეში">
            <Input type="number" min={1} max={3650} required value={f.intervalDays} onChange={(e) => setF({ ...f, intervalDays: e.target.value })} />
          </Field>
          <Field label="პირველი შესრულება">
            <Input type="date" required value={f.firstDueAt} onChange={(e) => setF({ ...f, firstDueAt: e.target.value })} />
          </Field>
          <Field label="პრიორიტეტი">
            <NativeSelect value={f.priority} onChange={(e) => setF({ ...f, priority: e.target.value as Priority })}>
              {PRIORITIES.map((p) => <option key={p} value={p}>{PRIORITY_LABELS[p]}</option>)}
            </NativeSelect>
          </Field>
          <Field label="შემსრულებელი" className="sm:col-span-2">
            <AssigneeSelect value={f.assigneeId} onChange={(assigneeId) => setF({ ...f, assigneeId })} />
          </Field>
          <Field label="შენიშვნა" className="sm:col-span-2">
            <Input value={f.notes} onChange={(e) => setF({ ...f, notes: e.target.value })} />
          </Field>
          <DialogFooter className="sm:col-span-2">
            <Button type="submit" disabled={busy}>{busy && <Spinner />} შექმნა</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
