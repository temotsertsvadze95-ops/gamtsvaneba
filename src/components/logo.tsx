import { Sprout } from "lucide-react";
import { cn } from "@/lib/utils";

export function Logo({ className, compact }: { className?: string; compact?: boolean }) {
  return (
    <div className={cn("flex items-center gap-2 font-extrabold", className)}>
      <span className="flex size-9 items-center justify-center rounded-full bg-primary text-primary-foreground">
        <Sprout className="size-5" />
      </span>
      {!compact && <span className="text-base tracking-tight">გამწვანება</span>}
    </div>
  );
}
