"use client";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { AlertTriangle, CalendarClock, CheckCircle2, MapPin, Pencil, Plus, ShieldAlert, Trash2, Repeat } from "lucide-react";
import { toast } from "sonner";
import { useApi } from "@/hooks/use-api";
import { Empty, ErrorBox, HealthBadge, LoadingList, PageHeader } from "@/components/common";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { QrDownload, QrImage } from "@/components/qr";
import { MapView } from "@/components/map";
import { TaskCard } from "@/components/task-card";
import { HealthDialog } from "@/components/health-dialog";
import { ScheduleDialog } from "@/components/schedule-dialog";
import { photoUrl } from "@/components/photos";
import { useUser } from "@/components/user-provider";
import { api } from "@/lib/fetcher";
import { HEALTH_LABELS, PLANT_KIND_LABELS, TASK_TYPE_LABELS } from "@/lib/constants";
import { fmtDate, fmtDateTime, isOverdue } from "@/lib/format";
import type { HealthLogDTO, PlantDTO, ScheduleDTO, SpeciesDTO, TaskDTO } from "@/lib/types";
import { cn } from "@/lib/utils";

type Resp = {
  plant: PlantDTO;
  area: { _id: string; name: string; code: string; address: string };
  species: SpeciesDTO | null;
  healthLogs: HealthLogDTO[];
  openTasks: TaskDTO[];
  recentTasks: TaskDTO[];
  schedules: ScheduleDTO[];
  canManage: boolean;
};

export default function PlantDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { user } = useUser();
  const { data, error, reload } = useApi<Resp>(`/api/plants/${encodeURIComponent(id)}`);

  if (error) return <ErrorBox message={error} />;
  if (!data) return <LoadingList />;
  const { plant: p, area, species, healthLogs, openTasks, recentTasks, schedules, canManage } = data;
  const myTasks = openTasks.filter((t) => t.assigneeId === user?._id);

  async function remove() {
    if (!confirm(`წავშალოთ ${p.tagId}? ისტორიაც წაიშლება.`)) return;
    try {
      await api(`/api/plants/${p._id}`, { method: "DELETE" });
      toast.success("წაიშალა");
      router.push(`/areas/${area._id}`);
    } catch (e) {
      toast.error((e as Error).message);
    }
  }

  return (
    <>
      <PageHeader
        back={`/areas/${area._id}`}
        title={<span className="flex flex-wrap items-center gap-2"><span className="font-mono">{p.tagId}</span> · {species?.name} <HealthBadge status={p.health} /></span>}
        description={<span className="inline-flex items-center gap-1"><MapPin className="size-3.5" /> <Link className="underline" href={`/areas/${area._id}`}>{area.name}</Link>{area.address ? ` · ${area.address}` : ""}</span>}
        actions={
          canManage && (
            <>
              <Button asChild variant="outline"><Link href={`/plants/${p._id}/edit`}><Pencil /> რედაქტირება</Link></Button>
              <Button variant="outline" onClick={remove} aria-label="წაშლა"><Trash2 /></Button>
            </>
          )
        }
      />

      {/* Required actions — what the employee in front of the tree needs to do */}
      <Card className={cn("mb-4", openTasks.some((t) => isOverdue(t.dueDate)) ? "border-red-200" : "border-emerald-200")}>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            {openTasks.length ? <AlertTriangle className="size-5 text-amber-600" /> : <CheckCircle2 className="size-5 text-emerald-600" />}
            საჭირო მოქმედებები
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {openTasks.length ? (
            <div className="grid gap-2 lg:grid-cols-2">
              {(myTasks.length ? [...myTasks, ...openTasks.filter((t) => !myTasks.includes(t))] : openTasks).map((t) => <TaskCard key={t._id} task={t} />)}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">ამ მცენარეზე ღია დავალება არ არის.</p>
          )}
          <div className="flex flex-wrap gap-2 pt-1">
            <HealthDialog plantId={p._id} current={p.health} onDone={reload} />
            <Button asChild variant="outline"><Link href={`/issues/new?plantId=${p._id}`}><ShieldAlert /> პრობლემის შეტყობინება</Link></Button>
            {canManage && <Button asChild><Link href={`/tasks/new?plantId=${p._id}`}><Plus /> დავალება</Link></Button>}
            {canManage && <ScheduleDialog plantId={p._id} species={species} onCreated={reload} />}
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card>
          <CardContent className="flex flex-col items-center gap-3">
            <QrImage tagId={p.tagId} size={180} />
            <p className="font-mono text-lg font-bold tracking-wider">{p.tagId}</p>
            <QrDownload tagId={p.tagId} />
          </CardContent>
        </Card>
        <Card className="lg:col-span-2">
          <CardHeader><CardTitle>ინფორმაცია</CardTitle></CardHeader>
          <CardContent>
            <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm sm:grid-cols-3">
              <div><dt className="text-xs text-muted-foreground">სახეობა</dt><dd>{species?.name}{species?.latinName && <i className="block text-xs text-muted-foreground">{species.latinName}</i>}</dd></div>
              <div><dt className="text-xs text-muted-foreground">ტიპი</dt><dd>{species ? PLANT_KIND_LABELS[species.kind] : "—"}</dd></div>
              <div><dt className="text-xs text-muted-foreground">დარგვის თარიღი</dt><dd>{fmtDate(p.plantedAt)}</dd></div>
              <div><dt className="text-xs text-muted-foreground">ბოლო მოვლა</dt><dd>{fmtDate(p.lastMaintenanceAt)}</dd></div>
              <div><dt className="text-xs text-muted-foreground">შემდეგი მოვლა</dt><dd className={cn(isOverdue(p.nextMaintenanceAt) && "font-medium text-red-700")}>{fmtDate(p.nextMaintenanceAt)}</dd></div>
              <div><dt className="text-xs text-muted-foreground">რეგისტრირებულია</dt><dd>{fmtDate(p.createdAt)}</dd></div>
            </dl>
            {p.notes && <p className="mt-4 text-sm whitespace-pre-line text-muted-foreground">{p.notes}</p>}
            {schedules.length > 0 && (
              <div className="mt-4 flex flex-wrap gap-2">
                {schedules.map((s) => (
                  <span key={s._id} className="inline-flex items-center gap-1 rounded-full bg-secondary px-3 py-1 text-xs">
                    <Repeat className="size-3" /> {TASK_TYPE_LABELS[s.taskType]} ყოველ {s.intervalDays} დღეში{s.targetType === "area" ? " (ტერიტორია)" : ""}
                  </span>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {p.location && <div className="mt-4"><MapView markers={[{ id: p._id, ...p.location, label: p.tagId }]} height={220} /></div>}

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <section>
          <h2 className="mb-3 font-semibold">ჯანმრთელობის ისტორია</h2>
          {healthLogs.length ? (
            <ol className="relative space-y-4 border-l pl-5">
              {healthLogs.map((l) => (
                <li key={l._id} className="relative">
                  <span className="absolute top-1.5 -left-[26px] size-2.5 rounded-full bg-primary" />
                  <div className="flex flex-wrap items-center gap-2 text-sm">
                    <HealthBadge status={l.status} />
                    {l.previousStatus && l.previousStatus !== l.status && <span className="text-xs text-muted-foreground">(იყო: {HEALTH_LABELS[l.previousStatus]})</span>}
                  </div>
                  <p className="mt-0.5 text-xs text-muted-foreground">{fmtDateTime(l.createdAt)} · {l.userName ?? "—"}</p>
                  {l.note && <p className="mt-1 text-sm">{l.note}</p>}
                  {l.photoId && (
                    <a href={photoUrl(l.photoId)} target="_blank" rel="noreferrer" className="mt-2 block size-20 overflow-hidden rounded-lg border">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={photoUrl(l.photoId)} alt="" className="size-full object-cover" loading="lazy" />
                    </a>
                  )}
                </li>
              ))}
            </ol>
          ) : <Empty title="ისტორია ცარიელია" />}
        </section>
        <section>
          <h2 className="mb-3 font-semibold">შესრულებული სამუშაოები</h2>
          {recentTasks.length ? <div className="space-y-2">{recentTasks.map((t) => <TaskCard key={t._id} task={t} />)}</div> : <Empty icon={CalendarClock} title="ჯერ არაფერი შესრულებულა" />}
        </section>
      </div>
    </>
  );
}
