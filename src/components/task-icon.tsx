import { Bug, Droplets, Eye, Recycle, Scissors, Sprout } from "lucide-react";
import type { TaskType } from "@/lib/constants";
import { cn } from "@/lib/utils";

const MAP: Record<TaskType, { icon: React.ComponentType<{ className?: string }>; cls: string }> = {
  watering: { icon: Droplets, cls: "bg-sky-100 text-sky-700" },
  spraying: { icon: Bug, cls: "bg-violet-100 text-violet-700" },
  fertilizing: { icon: Sprout, cls: "bg-lime-100 text-lime-700" },
  pruning: { icon: Scissors, cls: "bg-amber-100 text-amber-700" },
  replacement: { icon: Recycle, cls: "bg-emerald-100 text-emerald-700" },
  inspection: { icon: Eye, cls: "bg-stone-200 text-stone-700" },
};

export function TaskTypeIcon({ type, className }: { type: TaskType; className?: string }) {
  const { icon: Icon, cls } = MAP[type];
  return (
    <span className={cn("flex size-11 shrink-0 items-center justify-center rounded-2xl", cls, className)}>
      <Icon className="size-5" />
    </span>
  );
}
