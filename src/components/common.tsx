"use client";
import Link from "next/link";
import { cloneElement, isValidElement, useId } from "react";
import { ArrowLeft, Loader2 } from "lucide-react";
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
      <PhotoScan photo={photo} className="-mx-4 mb-5 rounded-b-[2rem] border-b border-white/10 md:mx-0 md:rounded-[2rem] md:border">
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
          <Link href={back} aria-label="უკან" className="mb-3 flex size-11 items-center justify-center rounded-full bg-card shadow-xs transition-colors hover:bg-accent">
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
    <div className="flex flex-col items-center justify-center rounded-3xl bg-card px-6 pt-4 pb-10 text-center">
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
  // the one tile that matters most gets the lime field; alerts get a red ring, never a red fill
  const tones = {
    default: { box: "bg-card", icon: "bg-secondary text-secondary-foreground", label: "text-muted-foreground" },
    good: { box: "bg-card", icon: "bg-emerald-400/20 text-emerald-300", label: "text-muted-foreground" },
    warn: { box: "bg-card", icon: "bg-amber-400/20 text-amber-200", label: "text-muted-foreground" },
    danger: { box: "bg-card ring-2 ring-red-400/70", icon: "bg-red-500/20 text-red-200", label: "font-medium text-red-200" },
    highlight: { box: "bg-lime text-lime-foreground", icon: "bg-lime-foreground/10 text-lime-foreground", label: "text-lime-foreground/80" },
  }[tone];
  const inner = (
    <div className={cn("flex h-full flex-col gap-2 rounded-3xl border border-white/12 p-3.5 backdrop-blur-xl transition-transform active:scale-[0.98]", tones.box)}>
      {Icon && (
        <span className={cn("flex size-8 items-center justify-center rounded-full", tones.icon)}>
          <Icon className="size-[18px]" />
        </span>
      )}
      <div className="min-w-0">
        <div className="text-3xl leading-none font-extrabold tracking-tight tabular-nums">{value}</div>
        <div className={cn("mt-1.5 text-[13px] leading-tight break-words", tones.label)}>{label}</div>
      </div>
    </div>
  );
  return href ? <Link href={href} className="block rounded-3xl">{inner}</Link> : inner;
}
