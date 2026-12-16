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

export function PageHeader({
  title, description, actions, back,
}: { title: React.ReactNode; description?: React.ReactNode; actions?: React.ReactNode; back?: string }) {
  return (
    <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        {back && (
          <Link href={back} className="mb-1 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
            <ArrowLeft className="size-4" /> უკან
          </Link>
        )}
        <h1 className="text-xl font-semibold tracking-tight md:text-2xl">{title}</h1>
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
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed px-6 py-12 text-center">
      {Icon && <Icon className="mb-3 size-10 text-muted-foreground/60" />}
      <p className="font-medium">{title}</p>
      {children && <div className="mt-2 text-sm text-muted-foreground">{children}</div>}
    </div>
  );
}

export function LoadingList({ rows = 4 }: { rows?: number }) {
  return (
    <div className="space-y-3">
      {Array.from({ length: rows }).map((_, i) => (
        <Skeleton key={i} className="h-16 w-full" />
      ))}
    </div>
  );
}

export function ErrorBox({ message }: { message: string }) {
  return <div className="rounded-lg border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">{message}</div>;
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
  label: string; value: React.ReactNode; icon?: React.ComponentType<{ className?: string }>; tone?: "default" | "warn" | "danger" | "good"; href?: string;
}) {
  const tones = {
    default: "bg-secondary text-secondary-foreground",
    warn: "bg-amber-100 text-amber-800",
    danger: "bg-red-100 text-red-700",
    good: "bg-emerald-100 text-emerald-800",
  };
  const inner = (
    <div className="flex items-center gap-3 rounded-xl border bg-card p-4 shadow-xs transition-colors hover:bg-accent/40">
      {Icon && (
        <span className={cn("flex size-10 shrink-0 items-center justify-center rounded-lg", tones[tone])}>
          <Icon className="size-5" />
        </span>
      )}
      <div className="min-w-0">
        <div className="text-2xl font-semibold leading-tight">{value}</div>
        <div className="line-clamp-2 text-xs leading-tight text-muted-foreground">{label}</div>
      </div>
    </div>
  );
  return href ? <Link href={href}>{inner}</Link> : inner;
}
