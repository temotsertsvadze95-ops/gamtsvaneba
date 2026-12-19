"use client";
import { useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { ClipboardList, MapPin, Pencil, Plus, Printer, Repeat, Trash2, Trees, User } from "lucide-react";
import { toast } from "sonner";
import { useApi } from "@/hooks/use-api";
import { Empty, ErrorBox, HealthBadge, LoadingList, PageHeader } from "@/components/common";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { MapView } from "@/components/map";
import { TaskCard } from "@/components/task-card";
import { ScheduleDialog } from "@/components/schedule-dialog";
import { ScheduleList } from "@/components/schedule-list";
import { useUser } from "@/components/user-provider";
import { api } from "@/lib/fetcher";
import { AREA_TYPE_LABELS, HEALTH_BADGE, HEALTH_LABELS, HEALTH_STATUSES, type HealthStatus } from "@/lib/constants";
import { fmtDate, isOverdue } from "@/lib/format";
import type { AreaDTO, PlantDTO, ScheduleDTO, TaskDTO } from "@/lib/types";
import { cn } from "@/lib/utils";
import { PlantThumb, seedOf } from "@/components/plant-art";
import { useConfirm } from "@/components/confirm";

type AreaResp = { area: AreaDTO; managers: { _id: string; name: string }[]; healthCounts: Partial<Record<HealthStatus, number>>; canManage: boolean };
const MARKER_COLORS: Record<HealthStatus, string> = { healthy: "#16a34a", newly_planted: "#84cc16", damaged: "#f59e0b", dried_out: "#dc2626" };

export default function AreaDetailPage() {
  const [ask, confirmDialog] = useConfirm();
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { isAdmin, canManage: roleCanManage } = useUser();
  const [tab, setTab] = useState<"plants" | "tasks" | "schedules">("plants");
  const [health, setHealth] = useState<string>("");
  const area = useApi<AreaResp>(`/api/areas/${id}`);
  const plants = useApi<{ plants: PlantDTO[]; total: number }>(`/api/plants?areaId=${id}${health ? `&health=${health}` : ""}`);
  const tasks = useApi<{ tasks: TaskDTO[] }>(roleCanManage ? `/api/tasks?areaId=${id}&status=open` : null);
  const schedules = useApi<{ schedules: ScheduleDTO[] }>(roleCanManage ? `/api/schedules?areaId=${id}` : null);

  if (area.error) return <ErrorBox message={area.error} />;
  if (!area.data) return <LoadingList />;
  const { area: a, managers, healthCounts, canManage } = area.data;

  async function remove() {
    if (!(await ask({ title: `წავშალოთ "${a.name}"?` }))) return;
    try {
      await api(`/api/areas/${id}`, { method: "DELETE" });
      toast.success("წაიშალა");
      router.push("/areas");
    } catch (e) {
      toast.error((e as Error).message);
    }
  }

  const plantMarkers = (plants.data?.plants ?? []).filter((p) => p.location).map((p) => ({
    id: p._id, ...p.location!, label: `${p.tagId} · ${p.species?.name ?? ""} · ${HEALTH_LABELS[p.health]}`, href: `/plants/${p._id}`, color: MARKER_COLORS[p.health],
  }));
  const markers = plantMarkers.length ? plantMarkers : a.location ? [{ id: a._id, ...a.location, label: a.name }] : [];

  return (
    <>
      {confirmDialog}
      <PageHeader
        back="/areas"
        title={<span className="flex flex-wrap items-center gap-2">{a.name} <Badge variant="secondary">{AREA_TYPE_LABELS[a.type]}</Badge></span>}
        description={<span className="inline-flex items-center gap-1"><MapPin className="size-3.5" /> {a.address || "მისამართი არ არის"} · <span className="font-mono">{a.code}</span></span>}
        actions={
          canManage && (
            <>
              <Button asChild variant="outline"><Link href={`/areas/${id}/labels`}><Printer /> QR ეტიკეტები</Link></Button>
              <Button asChild variant="outline"><Link href={`/areas/${id}/edit`}><Pencil /> რედაქტირება</Link></Button>
              {isAdmin && <Button variant="outline" onClick={remove} aria-label="წაშლა"><Trash2 /></Button>}
            </>
          )
        }
      />

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2">
          {markers.length ? <MapView markers={markers} height={300} /> : <Empty icon={MapPin} title="მდებარეობა არ არის მითითებული" />}
        </div>
        <Card>
          <CardContent className="space-y-4">
            <div>
              <p className="text-xs text-muted-foreground">მცენარეები სულ</p>
              <p className="text-3xl font-semibold">{Object.values(healthCounts).reduce((s, n) => s + (n ?? 0), 0)}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              {HEALTH_STATUSES.map((h) => (
                <button key={h} onClick={() => { setHealth(health === h ? "" : h); setTab("plants"); }}>
                  <Badge variant={HEALTH_BADGE[h]} className={cn(health === h && "ring-2 ring-ring")}>{HEALTH_LABELS[h]}: {healthCounts[h] ?? 0}</Badge>
                </button>
              ))}
            </div>
            {a.sizeSqm ? <p className="text-sm">ფართობი: <b>{a.sizeSqm.toLocaleString()} მ²</b></p> : null}
            <div className="text-sm">
              <p className="mb-1 text-xs text-muted-foreground">მენეჯერები</p>
              {managers.length ? managers.map((m) => <p key={m._id} className="flex items-center gap-1"><User className="size-3.5" /> {m.name}</p>) : <p className="text-muted-foreground">—</p>}
            </div>
            {a.description && <p className="text-sm whitespace-pre-line text-muted-foreground">{a.description}</p>}
          </CardContent>
        </Card>
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-2">
        <div className="inline-flex rounded-full border border-white/12 bg-card p-1 backdrop-blur-md">
          {([["plants", "მცენარეები", Trees], ...(roleCanManage ? [["tasks", "ღია დავალებები", ClipboardList], ["schedules", "გრაფიკები", Repeat]] : [])] as [typeof tab, string, typeof Trees][]).map(([k, label, Icon]) => (
            <button key={k} onClick={() => setTab(k)} className={cn("inline-flex items-center gap-1.5 min-h-10 rounded-full px-3 text-sm", tab === k ? "bg-white font-semibold text-forest" : "text-muted-foreground")}>
              <Icon className="size-4" /> {label}
            </button>
          ))}
        </div>
        <div className="flex-1" />
        {canManage && tab === "plants" && <Button asChild><Link href={`/plants/new?areaId=${id}`}><Plus /> მცენარე</Link></Button>}
        {canManage && tab === "tasks" && <Button asChild><Link href={`/tasks/new?areaId=${id}`}><Plus /> დავალება</Link></Button>}
        {canManage && tab === "schedules" && <ScheduleDialog areaId={id} onCreated={() => { schedules.reload(); tasks.reload(); }} trigger={<Button><Plus /> გრაფიკი</Button>} />}
      </div>

      <div className="mt-4">
        {tab === "plants" &&
          (!plants.data ? <LoadingList /> : !plants.data.plants.length ? <Empty icon={Trees} title="მცენარეები არ არის" /> : (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 [&>*]:min-w-0">
              {plants.data.plants.map((p) => (
                <Link key={p._id} href={`/plants/${p._id}`} className="flex items-center gap-3 surface p-3 transition-transform active:scale-[0.99]">
                  <PlantThumb kind={p.species?.kind} seed={seedOf(p._id)} health={p.health} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-bold">{p.species?.name ?? "—"}</p>
                    <p className="font-mono text-[13px] text-muted-foreground">{p.tagId}</p>
                    <p className={cn("text-[13px] text-muted-foreground", isOverdue(p.nextMaintenanceAt) && "font-semibold text-red-300")}>შემდეგი მოვლა: {fmtDate(p.nextMaintenanceAt)}</p>
                  </div>
                  <HealthBadge status={p.health} />
                </Link>
              ))}
            </div>
          ))}
        {tab === "tasks" && (!tasks.data ? <LoadingList /> : !tasks.data.tasks.length ? <Empty icon={ClipboardList} title="ღია დავალებები არ არის" /> : (
          <div className="grid gap-3 lg:grid-cols-2 [&>*]:min-w-0">{tasks.data.tasks.map((t) => <TaskCard key={t._id} task={t} />)}</div>
        ))}
        {tab === "schedules" && (!schedules.data ? <LoadingList /> : (
          <ScheduleList schedules={schedules.data.schedules} canManage={canManage} onChange={() => { schedules.reload(); tasks.reload(); }} />
        ))}
      </div>
    </>
  );
}
