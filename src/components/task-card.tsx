"use client";
import Link from "next/link";
import { AlertTriangle, CalendarClock, Camera, MapPin, Repeat, TreeDeciduous, User } from "lucide-react";
import type { TaskDTO } from "@/lib/types";
import { fmtDate, fmtDateTime, isOverdue } from "@/lib/format";
import { cn } from "@/lib/utils";
import { PriorityBadge, StatusBadge } from "./common";
import { TaskTypeIcon } from "./task-icon";
import { photoUrl } from "./photos";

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
        overdue && "border-red-300"
      )}
    >
      <TaskTypeIcon type={task.type} />
      <div className="min-w-0 flex-1 space-y-1.5">
        <div className="flex items-start justify-between gap-2">
          <p className="min-w-0 font-medium leading-snug"><NoBreakTags text={task.title} /></p>
          <span className="shrink-0"><StatusBadge status={task.status} /></span>
        </div>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-muted-foreground">
          <span className={cn("inline-flex items-center gap-1", overdue && "font-semibold text-red-700")}>
            {overdue ? <AlertTriangle className="size-3.5" /> : <CalendarClock className="size-3.5" />}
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
        {task.priority !== "low" && (
          <div className="flex gap-1.5">
            <PriorityBadge priority={task.priority} />
          </div>
        )}
        {task.status === "completed" && task.photoIds?.length > 0 && (
          <div className="flex items-center gap-2 pt-1">
            {task.photoIds.slice(0, 3).map((id) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={id} src={photoUrl(id)} alt="ფოტო-დადასტურება" loading="lazy" className="size-14 rounded-md border object-cover" />
            ))}
            <span className="inline-flex items-center gap-1 text-[13px] text-muted-foreground">
              <Camera className="size-3.5" /> {task.photoIds.length}
              {task.completedAt && ` · ${fmtDateTime(task.completedAt)}`}
            </span>
          </div>
        )}
      </div>
    </Link>
  );
}
