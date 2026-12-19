"use client";
import Link from "next/link";
import { cloneElement, isValidElement, useId, useState } from "react";
import { ArrowLeft, Loader2, Search, SlidersHorizontal } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Label } from "@/components/ui/label";
import {
  HEALTH_BADGE, HEALTH_LABELS, PRIORITY_BADGE, PRIORITY_LABELS, TASK_STATUS_BADGE, TASK_STATUS_LABELS,
  type HealthStatus, type Priority, type TaskStatus,
} from "@/lib/constants";
import { cn } from "@/lib/utils";
import { PlantArt } from "@/components/plant-art";
import { PhotoScan, type PhotoKey } from "@/components/photo-scan";

export function PageHeader({
  title, description, actions, back, photo,
}: { title: React.ReactNode; description?: React.ReactNode; actions?: React.ReactNode; back?: string; photo?: PhotoKey }) {
  // monitoring sections open on their subject: a scanned plant photograph behind the title
  if (photo)
    return (
      <PhotoScan photo={photo} className="-mx-4 mb-5 rounded-b-[2rem] border-b border-hairline md:mx-0 md:rounded-[2rem] md:border">
        <div aria-hidden className="absolute inset-0 bg-[linear-gradient(to_top,oklch(0.14_0.03_152/0.92),oklch(0.14_0.03_152/0.35)_55%,oklch(0.14_0.03_152/0.55))]" />
        <div className="relative flex min-h-56 flex-col justify-end gap-3 px-5 pt-16 pb-5 sm:flex-row sm:items-end sm:justify-between md:min-h-64 md:px-8">
          <div className="min-w-0">
            <h1 className="text-[2rem] leading-tight md:text-4xl">{title}</h1>
            {description && <p className="mt-1 text-sm text-foreground/80">{description}</p>}
          </div>
          {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
        </div>
      </PhotoScan>
    );
  return (
    <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        {back && (
          <Link href={back} aria-label="უკან" className="mb-3 flex size-11 items-center justify-center rounded-full border border-hairline bg-white/5 backdrop-blur-xl transition-colors hover:bg-white/12">
            <ArrowLeft className="size-5" />
          </Link>
        )}
        <h1 className="text-2xl leading-tight md:text-3xl">{title}</h1>
        {description && <p className="mt-1 text-sm text-muted-foreground">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function HealthBadge({ status }: { status: HealthStatus }) {
  return <Badge variant={HEALTH_BADGE[status]}>{HEALTH_LABELS[status]}</Badge>;
}
export function StatusBadge({ status }: { status: TaskStatus }) {
  return <Badge variant={TASK_STATUS_BADGE[status]}>{TASK_STATUS_LABELS[status]}</Badge>;
}
export function PriorityBadge({ priority }: { priority: Priority }) {
  return <Badge variant={PRIORITY_BADGE[priority]}>{PRIORITY_LABELS[priority]}</Badge>;
}

export function Empty({ icon: Icon, title, children }: { icon?: React.ComponentType<{ className?: string }>; title: string; children?: React.ReactNode }) {
  return (
    <div className="surface flex flex-col items-center justify-center px-6 pt-4 pb-10 text-center">
      {/* every empty state gets the same young sprig; the icon is kept small beside the title */}
      <PlantArt kind="sprig" className="mb-2 h-28 w-24" />
      <p className="flex items-center gap-1.5 font-semibold">{Icon && <Icon className="size-4 text-muted-foreground" />}{title}</p>
      {children && <div className="mt-2 text-sm text-muted-foreground">{children}</div>}
    </div>
  );
}

export function LoadingList({ rows = 4 }: { rows?: number }) {
  return (
    <div className="space-y-3">
      {Array.from({ length: rows }).map((_, i) => (
        <Skeleton key={i} className="h-20 w-full rounded-3xl" />
      ))}
    </div>
  );
}

export function ErrorBox({ message }: { message: string }) {
  return <div className="rounded-2xl border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">{message}</div>;
}

export function Field({ label, children, className, hint }: { label: string; children: React.ReactNode; className?: string; hint?: string }) {
  const autoId = useId();
  // link the label to a single child control so screen readers announce it
  const child = isValidElement<{ id?: string }>(children) ? children : null;
  const id = child?.props.id ?? autoId;
  return (
    <div className={cn("space-y-1.5", className)}>
      <Label htmlFor={child ? id : undefined}>{label}</Label>
      {child ? cloneElement(child, { id }) : children}
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

export function Spinner({ className }: { className?: string }) {
  return <Loader2 className={cn("size-4 animate-spin", className)} />;
}

export function StatCard({ label, value, icon: Icon, tone = "default", href }: {
  label: string; value: React.ReactNode; icon?: React.ComponentType<{ className?: string }>; tone?: "default" | "warn" | "danger" | "good" | "highlight"; href?: string;
}) {
  // glass tiles with a lime line icon; the tile that matters most turns pale lime, alerts get a red hairline, never a red fill
  const tones = {
    default: { box: "", icon: "border-lime/35 bg-lime/10 text-lime", label: "text-muted-foreground" },
    good: { box: "", icon: "border-emerald-300/50 text-emerald-200", label: "text-muted-foreground" },
    warn: { box: "", icon: "border-amber-200/50 text-amber-100", label: "text-muted-foreground" },
    danger: { box: "border-overdue/45 shadow-[inset_0_1px_0_oklch(1_0_0/0.12),0_0_32px_-14px_var(--overdue)]", icon: "border-transparent bg-overdue/15 text-overdue", label: "font-semibold text-overdue" },
    highlight: { box: "border-lime/60 bg-lime-soft bg-none text-primary-foreground backdrop-blur-none", icon: "border-primary-foreground/25 bg-lime text-primary-foreground", label: "text-primary-foreground/75" },
  }[tone];
  const inner = (
    <div className={cn("surface flex h-full flex-col gap-2 rounded-[1.5rem] p-3.5 transition-transform active:scale-[0.98]", tones.box)}>
      {Icon && (
        <span className={cn("flex size-8 items-center justify-center rounded-full border", tones.icon)}>
          <Icon className="size-[18px]" />
        </span>
      )}
      <div className="min-w-0">
        <div className="text-3xl leading-none font-semibold tracking-tight tabular-nums">{value}</div>
        <div className={cn("mt-1.5 text-[13px] leading-tight break-words", tones.label)}>{label}</div>
      </div>
    </div>
  );
  return href ? <Link href={href} className="block rounded-3xl">{inner}</Link> : inner;
}

/** Editorial metadata line: a hairline pill holding short facts split by dots. */
export function MetaPills({ items, className }: { items: React.ReactNode[]; className?: string }) {
  const shown = items.filter((x) => x !== null && x !== undefined && x !== false && x !== "");
  if (!shown.length) return null;
  return (
    <p className={cn("meta-pill max-w-full overflow-hidden whitespace-nowrap", className)}>
      {shown.map((x, i) => (
        <span key={i} className="flex items-center gap-2">
          {i > 0 && <span aria-hidden className="size-1 rounded-full bg-current opacity-60" />}
          {x}
        </span>
      ))}
    </p>
  );
}

/** Vertical progress meter: a hairline capsule of stacked segments that fill from the bottom. */
export function VMeter({ value, max, segments = 8, label, className }: { value: number; max: number; segments?: number; label: string; className?: string }) {
  const filled = max > 0 ? Math.round((Math.min(value, max) / max) * segments) : 0;
  return (
    <div
      role="meter"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={value}
      aria-valuetext={`${value} / ${max}`}
      className={cn("flex w-6 flex-col-reverse gap-1 rounded-full border border-hairline p-1 backdrop-blur-md", className)}
    >
      {Array.from({ length: segments }).map((_, i) => (
        <span key={i} className={cn("min-h-2 flex-1 rounded-full transition-colors duration-500", i < filled ? "bg-lime" : "bg-white/10")} />
      ))}
    </div>
  );
}

/** Search field with its icon painted above the frosted input (backdrop-blur makes its own stacking layer). */
export function SearchInput({ className, ...props }: React.ComponentProps<typeof Input>) {
  return (
    <div className={cn("relative", className)}>
      <Search aria-hidden className="pointer-events-none absolute top-1/2 left-3 z-10 size-4 -translate-y-1/2 text-muted-foreground" />
      <Input type="search" className="pl-9" {...props} />
    </div>
  );
}

/**
 * List filters: the search stays in view; on phones the other filters fold behind one
 * "ფილტრები" button (with the active count) so the first results stay above the fold.
 */
export function FilterBar({ search, active = 0, className, children }: { search: React.ReactNode; active?: number; className?: string; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <div className={cn("mb-4 grid gap-2", className)}>
      <div className="flex gap-2 md:contents">
        <div className="min-w-0 flex-1 md:contents">{search}</div>
        <button
          type="button"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
          className="flex h-11 shrink-0 items-center gap-2 rounded-full border border-hairline bg-white/5 px-4 text-sm font-semibold backdrop-blur-xl md:hidden"
        >
          <SlidersHorizontal className="size-4" /> ფილტრები{active > 0 && <span className="rounded-full bg-lime px-1.5 text-xs text-lime-foreground tabular-nums">{active}</span>}
        </button>
      </div>
      <div className={cn("contents", !open && "max-md:hidden")}>{children}</div>
    </div>
  );
}
