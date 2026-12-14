"use client";
import Link from "next/link";
import { CalendarClock, MapPin, Repeat, TreeDeciduous, User } from "lucide-react";
import type { TaskDTO } from "@/lib/types";
import { TASK_TYPE_LABELS } from "@/lib/constants";
import { fmtDate, isOverdue } from "@/lib/format";
import { cn } from "@/lib/utils";
import { PriorityBadge, StatusBadge } from "./common";
import { TaskTypeIcon } from "./task-icon";

/** Keep plant tags (T-00070) on one line when the title wraps */
function NoBreakTags({ text }: { text: string }) {
  return (
    <>
      {text.split(/(T-\d{5})/).map((part, i) => (/^T-\d{5}$/.test(part) ? <span key={i} className="whitespace-nowrap">{part}</span> : part))}
    </>
  );
}

export function TaskCard({ task, showAssignee = true }: { task: TaskDTO; showAssignee?: boolean }) {
  const overdue = task.status !== "completed" && isOverdue(task.dueDate);
  return (
    <Link
      href={`/tasks/${task._id}`}
      className={cn(
        "flex gap-3 rounded-xl border bg-card p-3.5 shadow-xs transition-colors hover:bg-accent/40",
        overdue && "border-red-200 bg-red-50/40"
      )}
    >
      <TaskTypeIcon type={task.type} />
      <div className="min-w-0 flex-1 space-y-1.5">
        <div className="flex items-start justify-between gap-2">
          <p className="min-w-0 font-medium leading-snug"><NoBreakTags text={task.title} /></p>
          <span className="shrink-0"><StatusBadge status={task.status} /></span>
        </div>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
          <span className={cn("inline-flex items-center gap-1", overdue && "font-medium text-red-600")}>
            <CalendarClock className="size-3.5" />
            {fmtDate(task.dueDate)}
            {overdue && " · ვადაგადაცილებული"}
          </span>
          {task.area && (
            <span className="inline-flex items-center gap-1">
              <MapPin className="size-3.5" /> {task.area.name}
            </span>
          )}
          {task.plant && (
            <span className="inline-flex items-center gap-1">
              <TreeDeciduous className="size-3.5" /> {task.plant.tagId}
              {task.plant.speciesName ? ` · ${task.plant.speciesName}` : ""}
            </span>
          )}
          {showAssignee && (
            <span className="inline-flex items-center gap-1">
              <User className="size-3.5" /> {task.assignee?.name ?? "დაუნიშნავი"}
            </span>
          )}
          {task.scheduleId && <Repeat className="size-3.5" aria-label="განმეორებადი" />}
        </div>
        <div className="flex gap-1.5">
          <PriorityBadge priority={task.priority} />
          <span className="text-xs text-muted-foreground">{TASK_TYPE_LABELS[task.type]}</span>
        </div>
      </div>
    </Link>
  );
}
