import { Droplets } from "lucide-react";
import { HEALTH_LABELS, type HealthStatus } from "@/lib/constants";
import { cn } from "@/lib/utils";
import s from "./welcome.module.css";

/** The app's four plant health states (labels come from the app itself), shared by cards, badges and map pins */
export const STATUS: Record<HealthStatus, { label: string; color: string; text: string }> = {
  healthy: { label: HEALTH_LABELS.healthy, color: "var(--lp-leaf)", text: "ხე კარგად არის, მოვლა გრაფიკით მიდის." },
  newly_planted: { label: HEALTH_LABELS.newly_planted, color: "var(--lp-water)", text: "პირველი წლები: ხშირი მორწყვა და დაკვირვება." },
  damaged: { label: HEALTH_LABELS.damaged, color: "var(--lp-amber)", text: "საჭიროა გასხვლა ან მკურნალობა." },
  dried_out: { label: HEALTH_LABELS.dried_out, color: "var(--lp-clay)", text: "ხე შესაცვლელია, იქმნება ჩანაცვლების დავალება." },
};

export type Status = HealthStatus;

export function Badge({ status, className }: { status: Status; className?: string }) {
  return (
    <span className={cn(s.chip, className)} style={{ color: STATUS[status].color }}>
      <i className="size-2 rounded-full bg-current" />
      {STATUS[status].label}
    </span>
  );
}

/** Task review states: about the work, never about the tree's health */
export const TASK = {
  pending: "მოლოდინში",
  approved: "დამტკიცებული",
  rework: "შესწორებაზე",
} as const;

export function TaskBadge({ state, className }: { state: keyof typeof TASK; className?: string }) {
  return <span className={cn(s.chip, s.chipTask, className)}>{TASK[state]}</span>;
}

/** Care signal (a recommendation), shown as a line, not as a status */
export function Care({ children, className }: { children: string; className?: string }) {
  return (
    <span className={cn("flex items-center gap-1.5 text-xs text-[var(--lp-ink-soft)]", className)}>
      <Droplets className="size-3.5 shrink-0 text-[var(--lp-water)]" />
      {children}
    </span>
  );
}
