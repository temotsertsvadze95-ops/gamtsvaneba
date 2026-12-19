import { Bug, Droplets, Eye, Recycle, Scissors, Sprout } from "lucide-react";
import type { TaskType } from "@/lib/constants";
import { cn } from "@/lib/utils";

const MAP: Record<TaskType, { icon: React.ComponentType<{ className?: string }>; cls: string }> = {
  watering: { icon: Droplets, cls: "text-sky-100" },
  spraying: { icon: Bug, cls: "text-violet-100" },
  fertilizing: { icon: Sprout, cls: "text-lime" },
  pruning: { icon: Scissors, cls: "text-amber-100" },
  replacement: { icon: Recycle, cls: "text-emerald-200" },
  inspection: { icon: Eye, cls: "text-foreground" },
};

export function TaskTypeIcon({ type, className }: { type: TaskType; className?: string }) {
  const { icon: Icon, cls } = MAP[type];
  return (
    <span className={cn("flex size-11 shrink-0 items-center justify-center rounded-2xl border border-hairline bg-white/5 backdrop-blur-md", cls, className)}>
      <Icon className="size-5" />
    </span>
  );
}
