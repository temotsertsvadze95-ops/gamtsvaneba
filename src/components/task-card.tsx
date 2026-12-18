"use client";
import Link from "next/link";
import { AlertTriangle, ArrowRight, CalendarClock, Camera, MapPin, Repeat, TreeDeciduous, User } from "lucide-react";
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
  const proof = task.status === "completed" ? task.photoIds ?? [] : [];
  return (
    <Link
      href={`/tasks/${task._id}`}
      className={cn(
        "group flex min-w-0 gap-3 surface p-3 transition-transform active:scale-[0.99]",
        overdue && "ring-2 ring-red-400/70"
      )}
    >
      {proof.length ? (
        // round lens: a soft green ring and glow, a dark vignette inside; no white sheen over the photo
        <span className="relative size-[72px] shrink-0 overflow-hidden rounded-full border-2 border-emerald-300/35 shadow-[0_0_18px_-2px_oklch(0.75_0.14_150/0.45)] after:absolute after:inset-0 after:rounded-full after:shadow-[inset_0_0_14px_oklch(0.12_0.03_150/0.6)]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={photoUrl(proof[0])} alt="ფოტო-დადასტურება" loading="lazy" className="size-full object-cover" />
        </span>
      ) : (
        <TaskTypeIcon type={task.type} className="size-[72px] rounded-full border-2 border-emerald-300/20 [&_svg]:size-7" />
      )}
      <div className="min-w-0 flex-1 space-y-1.5 py-0.5">
        {/* status sits above the title so long Georgian words get the full width */}
        <StatusBadge status={task.status} />
        <p className="leading-snug font-bold break-words"><NoBreakTags text={task.title} /></p>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-muted-foreground">
          <span className={cn("inline-flex flex-wrap items-center gap-1", overdue && "font-semibold text-red-300")}>
            {overdue ? <AlertTriangle className="size-3.5" /> : <CalendarClock className="size-3.5" />}
            {fmtDate(task.dueDate)}
            {overdue && <span>· ვადაგადაცილებული</span>}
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
        <div className="flex items-center gap-2">
          {task.priority !== "low" && <PriorityBadge priority={task.priority} />}
          {proof.length > 0 && (
            <span className="flex items-center gap-1.5">
              {proof.slice(1, 3).map((id) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img key={id} src={photoUrl(id)} alt="ფოტო-დადასტურება" loading="lazy" className="size-8 rounded-full border border-emerald-300/35 object-cover" />
              ))}
              <span className="inline-flex items-center gap-1 text-[13px] text-muted-foreground">
                <Camera className="size-3.5" /> {proof.length}
                {task.completedAt && ` · ${fmtDateTime(task.completedAt)}`}
              </span>
            </span>
          )}
        </div>
      </div>
      <span className="flex size-9 shrink-0 items-center justify-center self-center rounded-full border border-white/15 bg-white/10 text-forest-foreground transition-transform group-hover:translate-x-0.5">
        <ArrowRight className="size-4" />
      </span>
    </Link>
  );
}
