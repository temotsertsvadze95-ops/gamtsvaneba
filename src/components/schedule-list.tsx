"use client";
import { Pause, Play, Repeat, Trash2 } from "lucide-react";
import Link from "next/link";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Empty } from "./common";
import { TaskTypeIcon } from "./task-icon";
import { api } from "@/lib/fetcher";
import { TASK_TYPE_LABELS, PRIORITY_LABELS } from "@/lib/constants";
import { fmtDate, isOverdue } from "@/lib/format";
import type { ScheduleDTO } from "@/lib/types";
import { useConfirm } from "@/components/confirm";

export function ScheduleList({ schedules, onChange, canManage, showTarget = true }: {
  schedules: ScheduleDTO[]; onChange: () => void; canManage: boolean; showTarget?: boolean;
}) {
  const [ask, confirmDialog] = useConfirm();
  async function toggle(s: ScheduleDTO) {
    try {
      await api(`/api/schedules/${s._id}`, { method: "PATCH", json: { active: !s.active } });
      onChange();
    } catch (e) {
      toast.error((e as Error).message);
    }
  }
  async function remove(s: ScheduleDTO) {
    if (!(await ask({ title: "წავშალოთ გრაფიკი?", description: "მოლოდინში მყოფი დავალებაც წაიშლება." }))) return;
    try {
      await api(`/api/schedules/${s._id}`, { method: "DELETE" });
      onChange();
    } catch (e) {
      toast.error((e as Error).message);
    }
  }
  if (!schedules.length) return <Empty icon={Repeat} title="განმეორებადი გრაფიკი არ არის" />;
  return (
    <div className="space-y-2">
      {confirmDialog}
      {schedules.map((s) => (
        <div key={s._id} className="flex items-center gap-3 surface p-3">
          <TaskTypeIcon type={s.taskType} />
          <div className="min-w-0 flex-1">
            <p className="font-medium">
              {TASK_TYPE_LABELS[s.taskType]} · ყოველ {s.intervalDays} დღეში {!s.active && <Badge variant="stone">შეჩერებული</Badge>}
            </p>
            <p className="text-xs text-muted-foreground">
              {showTarget && (
                <>
                  {s.plant ? <Link className="underline" href={`/plants/${s.plant._id}`}>{s.plant.tagId}</Link> : s.area?.name}
                  {" · "}
                </>
              )}
              <span className={s.active && isOverdue(s.nextDueAt) ? "font-semibold text-overdue" : undefined}>შემდეგი: {fmtDate(s.nextDueAt)}{s.active && isOverdue(s.nextDueAt) ? " (გასულია)" : ""}</span> · {s.assignee?.name ?? "დაუნიშნავი"} · {PRIORITY_LABELS[s.priority]}
            </p>
          </div>
          {canManage && (
            <div className="flex gap-1">
              <Button size="icon" variant="ghost" onClick={() => toggle(s)} title={s.active ? "შეჩერება" : "გაგრძელება"} aria-label={s.active ? "შეჩერება" : "გაგრძელება"}>
                {s.active ? <Pause /> : <Play />}
              </Button>
              <Button size="icon" variant="ghost" onClick={() => remove(s)} title="წაშლა" aria-label="წაშლა">
                <Trash2 />
              </Button>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
