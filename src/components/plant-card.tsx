import Link from "next/link";
import type { PlantDTO } from "@/lib/types";
import { HEALTH_LABELS } from "@/lib/constants";
import { fmtDate, fmtDue, isLongOverdue, isOverdue } from "@/lib/format";
import { cn } from "@/lib/utils";
import { HealthBadge } from "./common";
import { PlantThumb, seedOf } from "./plant-art";

/** One spoken name for the whole row, instead of its text run together */
const labelOf = (p: PlantDTO) => `${p.tagId}, ${p.species?.name ?? ""}, ${p.area?.name ?? ""}, ${HEALTH_LABELS[p.health]}, მოვლა: ${fmtDue(p.nextMaintenanceAt)}`;

/** Health on the row: the normal state stays quiet so colour only marks plants that need a look */
function Health({ status }: { status: PlantDTO["health"] }) {
  return status === "healthy" ? <span className="text-xs text-muted-foreground">{HEALTH_LABELS[status]}</span> : <HealthBadge status={status} />;
}

/** Next care in words; colour only once it is more than a week late, so it still means something when most are due */
function Due({ at, className }: { at?: string | null; className?: string }) {
  return (
    <span title={at ? `შემდეგი მოვლა: ${fmtDate(at)}` : undefined} className={cn("text-xs whitespace-nowrap tabular-nums",
      isLongOverdue(at) ? "font-semibold text-overdue" : isOverdue(at) ? "text-foreground" : "text-muted-foreground", className)}>
      {fmtDue(at)}
    </span>
  );
}

/** The same plant as one compact row, for scanning long lists */
export function PlantRow({ plant: p, hideArea }: { plant: PlantDTO; hideArea?: boolean }) {
  return (
    <Link href={`/plants/${p._id}`} aria-label={labelOf(p)} className="flex min-w-0 items-center gap-3 surface p-3 transition-transform active:scale-[0.99]">
      <PlantThumb kind={p.species?.kind} seed={seedOf(p._id)} health={p.health} />
      <div className="min-w-0 flex-1">
        <p className="font-mono font-semibold">{p.tagId}</p>
        <p className="truncate text-[13px]">{p.species?.name ?? "—"}</p>
        {!hideArea && <p className="truncate text-xs text-muted-foreground">{p.area?.name}</p>}
      </div>
      <div className="flex shrink-0 flex-col items-end gap-1">
        <Health status={p.health} />
        <Due at={p.nextMaintenanceAt} />
      </div>
    </Link>
  );
}
