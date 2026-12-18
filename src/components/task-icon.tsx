import { Bug, Droplets, Eye, Recycle, Scissors, Sprout } from "lucide-react";
import type { TaskType } from "@/lib/constants";
import { cn } from "@/lib/utils";

const MAP: Record<TaskType, { icon: React.ComponentType<{ className?: string }>; cls: string }> = {
  watering: { icon: Droplets, cls: "bg-sky-400/20 text-sky-200" },
  spraying: { icon: Bug, cls: "bg-violet-400/20 text-violet-200" },
  fertilizing: { icon: Sprout, cls: "bg-lime/20 text-lime" },
  pruning: { icon: Scissors, cls: "bg-amber-400/20 text-amber-300" },
  replacement: { icon: Recycle, cls: "bg-emerald-400/20 text-emerald-300" },
  inspection: { icon: Eye, cls: "bg-white/15 text-white/85" },
};

export function TaskTypeIcon({ type, className }: { type: TaskType; className?: string }) {
  const { icon: Icon, cls } = MAP[type];
  return (
    <span className={cn("flex size-11 shrink-0 items-center justify-center rounded-2xl", cls, className)}>
      <Icon className="size-5" />
    </span>
  );
}
