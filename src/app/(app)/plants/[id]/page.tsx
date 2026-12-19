"use client";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { AlertTriangle, ArrowLeft, CalendarClock, CheckCircle2, MapPin, Pencil, Plus, ShieldAlert, Trash2, Repeat, Sprout, Leaf, History, CalendarCheck, CalendarPlus } from "lucide-react";
import { toast } from "sonner";
import { useApi } from "@/hooks/use-api";
import { Empty, ErrorBox, HealthBadge, LoadingList } from "@/components/common";
import { Badge } from "@/components/ui/badge";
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
import { HEALTH_BADGE, HEALTH_LABELS, PLANT_KIND_LABELS, TASK_TYPE_LABELS } from "@/lib/constants";
import { fmtDate, fmtDateTime, isOverdue } from "@/lib/format";
import type { HealthLogDTO, PlantDTO, ScheduleDTO, SpeciesDTO, TaskDTO } from "@/lib/types";
import { cn } from "@/lib/utils";
import { PhotoScan } from "@/components/photo-scan";
import { useConfirm } from "@/components/confirm";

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
  const [ask, confirmDialog] = useConfirm();
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { user } = useUser();
  const { data, error, reload } = useApi<Resp>(`/api/plants/${encodeURIComponent(id)}`);

  if (error) return <ErrorBox message={error} />;
  if (!data) return <LoadingList />;
  const { plant: p, area, species, healthLogs, openTasks, recentTasks, schedules, canManage } = data;
  const myTasks = openTasks.filter((t) => t.assigneeId === user?._id);
  // newest field photo of this plant leads the page
  const heroPhoto = healthLogs.find((l) => l.photoId)?.photoId ?? recentTasks.find((t) => t.photoIds?.length)?.photoIds[0];

  async function remove() {
    if (!(await ask({ title: `წავშალოთ ${p.tagId}?`, description: "მცენარის ჯანმრთელობის ისტორიაც წაიშლება." }))) return;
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
      {confirmDialog}
      <section className="-mx-4 mb-4 rounded-b-[2rem] border-b border-white/10 bg-black/25 backdrop-blur-xl px-5 pt-2 pb-6 text-forest-foreground md:mx-0 md:rounded-[2rem] md:p-8">
        <div className="flex items-center gap-2">
          <Link href={`/areas/${area._id}`} aria-label="უკან" className="flex size-11 items-center justify-center rounded-full bg-white/10 hover:bg-white/15"><ArrowLeft className="size-5" /></Link>
          <span className="flex-1 text-center font-mono text-sm font-bold tracking-wider text-forest-foreground/80">{p.tagId}</span>
          {canManage ? (
            <div className="flex gap-1.5">
              <Link href={`/plants/${p._id}/edit`} aria-label="რედაქტირება" className="flex size-11 items-center justify-center rounded-full bg-white/10 hover:bg-white/15"><Pencil className="size-5" /></Link>
              <button onClick={remove} aria-label="წაშლა" className="flex size-11 items-center justify-center rounded-full bg-white/10 hover:bg-white/15"><Trash2 className="size-5" /></button>
            </div>
          ) : <span className="size-11" />}
        </div>
        <div className="relative mt-4">
          {heroPhoto ? (
            // the crew's newest photo of this very plant leads: it shows its real condition
            <a href={photoUrl(heroPhoto)} target="_blank" rel="noreferrer" className="relative block overflow-hidden rounded-3xl border border-white/10">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={photoUrl(heroPhoto)} alt={`${species?.name ?? p.tagId} — ბოლო საველე ფოტო`} className="aspect-[4/3] w-full object-cover md:aspect-[21/9]" />
              <span className="absolute top-3 left-3 rounded-full border border-white/20 bg-black/40 px-3 py-1 text-xs font-semibold backdrop-blur-xl">ბოლო საველე ფოტო</span>
            </a>
          ) : (
            // no field photo yet: a reference photo of this kind of plant under analysis
            <PhotoScan
              photo={species?.kind === "tree" ? "tree" : species?.kind === "grass" ? "leaves" : "sprout"}
              align={species?.kind === "tree" ? "xMidYMid" : "xMidYMax"}
              className="aspect-[4/3] w-full rounded-3xl border border-white/10 md:aspect-[21/9]"
              artClassName={cn(p.health === "dried_out" && "grayscale-[0.6] sepia-[0.5]")}
            />
          )}
          <Badge variant={HEALTH_BADGE[p.health]} className="absolute -bottom-3.5 left-1/2 -translate-x-1/2 px-4 py-1.5 text-sm font-bold shadow-md">{HEALTH_LABELS[p.health]}</Badge>
        </div>
        <h1 className="mt-7 text-[2rem] leading-[1.08] md:text-5xl">{species?.name ?? p.tagId}</h1>
        {species?.latinName && <p className="mt-1 text-forest-foreground/70 italic">{species.latinName}</p>}
        <p className="mt-2 inline-flex items-center gap-1 text-sm text-forest-foreground/85"><MapPin className="size-4" /> <Link className="underline underline-offset-2" href={`/areas/${area._id}`}>{area.name}</Link>{area.address ? ` · ${area.address}` : ""}</p>
        {/* the two things anyone standing at the tree can do, right where the scan lands */}
        <div className="mt-5 flex flex-wrap gap-2">
          <HealthDialog plantId={p._id} current={p.health} onDone={reload} />
          <Button asChild variant="ghost" className="bg-white/10 text-forest-foreground hover:bg-white/15 hover:text-forest-foreground"><Link href={`/issues/new?plantId=${p._id}`}><ShieldAlert /> პრობლემა</Link></Button>
        </div>
      </section>

      {/* Required actions — what the employee in front of the tree needs to do */}
      <section className="mb-6">
        <h2 className="mb-3 flex items-center gap-2 text-lg font-extrabold">
          {openTasks.length ? <AlertTriangle className="size-5 text-amber-300" /> : <CheckCircle2 className="size-5 text-emerald-300" />}
          საჭირო მოქმედებები
        </h2>
        {openTasks.length ? (
          <div className="grid gap-3 lg:grid-cols-2 [&>*]:min-w-0">
            {(myTasks.length ? [...myTasks, ...openTasks.filter((t) => !myTasks.includes(t))] : openTasks).map((t) => <TaskCard key={t._id} task={t} />)}
          </div>
        ) : (
          <p className="rounded-3xl bg-card p-4 text-sm text-muted-foreground">ამ მცენარეზე ღია დავალება არ არის.</p>
        )}
        {canManage && (
          <div className="mt-3 flex flex-wrap gap-2">
            <Button asChild variant="dark"><Link href={`/tasks/new?plantId=${p._id}`}><Plus /> დავალება</Link></Button>
            <ScheduleDialog plantId={p._id} species={species} onCreated={reload} />
          </div>
        )}
      </section>

      <div className="grid gap-4 lg:grid-cols-3 [&>*]:min-w-0">
        {/* the label QR is for whoever prints tags: hidden for field crews, folded away on phones */}
        {user?.role !== "employee" && (
          <>
            <Card className="max-md:hidden">
              <CardContent className="flex flex-col items-center gap-3">
                <QrImage tagId={p.tagId} size={180} />
                <p className="font-mono text-lg font-bold tracking-wider">{p.tagId}</p>
                <QrDownload tagId={p.tagId} />
              </CardContent>
            </Card>
            <details className="surface p-4 md:hidden">
              <summary className="flex cursor-pointer list-none items-center justify-between font-semibold [&::-webkit-details-marker]:hidden">
                QR ეტიკეტი <span className="font-mono text-sm text-muted-foreground">{p.tagId}</span>
              </summary>
              <div className="mt-4 flex flex-col items-center gap-3">
                <QrImage tagId={p.tagId} size={180} />
                <QrDownload tagId={p.tagId} />
              </div>
            </details>
          </>
        )}
        <Card className={user?.role === "employee" ? "lg:col-span-3" : "lg:col-span-2"}>
          <CardHeader><CardTitle className="text-lg font-extrabold">ინფორმაცია</CardTitle></CardHeader>
          <CardContent>
            <ul className="divide-y text-sm">
              {([
                [Leaf, "ტიპი", species ? PLANT_KIND_LABELS[species.kind] : "—", false],
                [Sprout, "დარგვის თარიღი", fmtDate(p.plantedAt), false],
                [History, "ბოლო მოვლა", fmtDate(p.lastMaintenanceAt), false],
                [CalendarCheck, "შემდეგი მოვლა", fmtDate(p.nextMaintenanceAt), isOverdue(p.nextMaintenanceAt)],
                [CalendarPlus, "რეგისტრირებულია", fmtDate(p.createdAt), false],
              ] as const).map(([Icon, label, value, late]) => (
                <li key={label} className="flex items-center gap-3 px-4 py-3">
                  <Icon className="size-[18px] text-muted-foreground" />
                  <span className="flex-1">{label}</span>
                  <span className={cn("tabular-nums text-muted-foreground", late && "font-semibold text-red-300")}>{value}</span>
                  <span className={cn("size-2 rounded-full", late ? "bg-red-500" : "bg-foreground")} />
                </li>
              ))}
            </ul>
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

      <div className="mt-6 grid gap-6 lg:grid-cols-2 [&>*]:min-w-0">
        <section>
          <h2 className="mb-3 text-lg font-extrabold">ჯანმრთელობის ისტორია</h2>
          {healthLogs.length ? (
            <ol className="relative space-y-4 border-l pl-5">
              {healthLogs.map((l) => (
                <li key={l._id} className="relative">
                  <span className="absolute top-1.5 -left-[27px] size-3 rounded-full border border-hairline bg-foreground ring-4 ring-background" />
                  <div className="flex flex-wrap items-center gap-2 text-sm">
                    <HealthBadge status={l.status} />
                    {l.previousStatus && l.previousStatus !== l.status && <span className="text-xs text-muted-foreground">(იყო: {HEALTH_LABELS[l.previousStatus]})</span>}
                  </div>
                  <p className="mt-0.5 text-xs text-muted-foreground">{fmtDateTime(l.createdAt)} · {l.userName ?? "—"}</p>
                  {l.note && <p className="mt-1 text-sm">{l.note}</p>}
                  {l.photoId && (
                    <a href={photoUrl(l.photoId)} target="_blank" rel="noreferrer" className="mt-2 block size-24 overflow-hidden rounded-2xl">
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
          <h2 className="mb-3 text-lg font-extrabold">შესრულებული სამუშაოები</h2>
          {recentTasks.length ? <div className="space-y-3">{recentTasks.map((t) => <TaskCard key={t._id} task={t} />)}</div> : <Empty icon={CalendarClock} title="ჯერ არაფერი შესრულებულა" />}
        </section>
      </div>
    </>
  );
}
