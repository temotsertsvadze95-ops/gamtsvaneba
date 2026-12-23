"use client";
import Link from "next/link";
import { AlertTriangle, ArrowRight, CalendarClock, Camera, MapPin, Repeat, TreeDeciduous, User } from "lucide-react";
import type { TaskDTO } from "@/lib/types";
import { fmtDate, fmtDateTime, isOverdue } from "@/lib/format";
import { cn } from "@/lib/utils";
import { PriorityBadge, StatusBadge } from "./common";
import { TaskTypeIcon } from "./task-icon";
import { photoUrl } from "./photos";
import { useUser } from "./user-provider";

/** Keep plant tags (T-00070) on one line when the title wraps */
export function NoBreakTags({ text }: { text: string }) {
  return (
    <>
      {text.split(/(T-\d{5})/).map((part, i) => (/^T-\d{5}$/.test(part) ? <span key={i} className="whitespace-nowrap">{part}</span> : part))}
    </>
  );
}

export function TaskCard({ task, showAssignee = true }: { task: TaskDTO; showAssignee?: boolean }) {
  const overdue = task.status !== "completed" && isOverdue(task.dueDate);
  const proof = task.status === "completed" ? task.photoIds ?? [] : [];
  const { user } = useUser();
  return (
    <Link
      href={`/tasks/${task._id}`}
      className={cn(
        "group flex min-w-0 gap-3 surface p-3 transition-transform active:scale-[0.99]",
        overdue && "border-overdue/45 shadow-[inset_0_1px_0_oklch(1_0_0/0.12),0_0_32px_-14px_var(--overdue)]"
      )}
    >
      {proof.length ? (
        // rounded frame: an off-white hairline, a dark vignette inside; no white sheen over the photo
        <span className="relative size-[72px] shrink-0 overflow-hidden rounded-2xl border border-hairline after:absolute after:inset-0 after:rounded-2xl after:shadow-[inset_0_0_14px_oklch(0.12_0.03_150/0.6)]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={photoUrl(proof[0])} alt="ფოტო-დადასტურება" loading="lazy" className="size-full object-cover" />
        </span>
      ) : (
        <TaskTypeIcon type={task.type} className="size-[72px] rounded-full [&_svg]:size-7" />
      )}
      <div className="min-w-0 flex-1 space-y-1.5 py-0.5">
        {/* status sits above the title so long Georgian words get the full width; high priority earns a pill
            only while it still tells something: an overdue card already says "do this now" */}
        <div className="flex flex-wrap items-center gap-1.5">
          <StatusBadge status={task.status} />
          {task.priority === "high" && !overdue && task.status !== "completed" && <PriorityBadge priority={task.priority} />}
          {task.scheduleId && <Repeat className="size-3.5 text-muted-foreground" aria-label="განმეორებადი" />}
        </div>
        <p className="leading-snug font-semibold break-words"><NoBreakTags text={task.title} /></p>
        <div className="space-y-0.5 text-[13px] text-muted-foreground">
          {/* when and where on one line each: date (with overdue), then area · plant */}
          <p className={cn("flex items-center gap-1", overdue && "-ml-0.5 w-fit gap-1.5 rounded-full bg-overdue/15 px-2 py-0.5 font-semibold text-overdue")}>
            {overdue ? <AlertTriangle className="size-3.5 shrink-0" /> : <CalendarClock className="size-3.5 shrink-0" />}
            {overdue ? `ვადაგასული · ${fmtDate(task.dueDate)}` : fmtDate(task.dueDate)}
          </p>
          {(task.area || task.plant) && (
            <p className="flex min-w-0 items-center gap-1">
              {task.plant ? <TreeDeciduous className="size-3.5 shrink-0" /> : <MapPin className="size-3.5 shrink-0" />}
              <span className="truncate">
                {[task.area?.name, task.plant && `${task.plant.tagId}${task.plant.speciesName ? ` ${task.plant.speciesName}` : ""}`].filter(Boolean).join(" · ")}
              </span>
            </p>
          )}
          {/* the viewer's own name on their own work tells them nothing */}
          {showAssignee && task.assigneeId !== user?._id && (
            <p className="flex items-center gap-1">
              <User className="size-3.5 shrink-0" /> {task.assignee?.name ?? "დაუნიშნავი"}
            </p>
          )}
        </div>
        {proof.length > 0 && (
          <div className="flex items-center gap-1.5">
            {proof.slice(1, 3).map((id) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={id} src={photoUrl(id)} alt="ფოტო-დადასტურება" loading="lazy" className="size-8 rounded-lg border border-hairline object-cover" />
            ))}
            <span className="inline-flex items-center gap-1 text-[13px] text-muted-foreground">
              <Camera className="size-3.5" /> {proof.length}
              {task.completedAt && ` · ${fmtDateTime(task.completedAt)}`}
            </span>
          </div>
        )}
      </div>
      <span className="flex size-9 shrink-0 items-center justify-center self-center rounded-full border border-white/15 bg-white/10 text-forest-foreground transition-transform group-hover:translate-x-0.5">
        <ArrowRight className="size-4" />
      </span>
    </Link>
  );
}
