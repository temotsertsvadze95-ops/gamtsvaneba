"use client";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { AlertTriangle, CalendarClock, CheckCircle2, MapPin, Pencil, Plus, ShieldAlert, Trash2, Repeat, Sprout, Leaf, History, CalendarCheck, CalendarPlus, QrCode, ClipboardCheck } from "lucide-react";
import { toast } from "sonner";
import { useApi } from "@/hooks/use-api";
import { Empty, ErrorBox, HealthBadge, LoadingList } from "@/components/common";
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
import { PhotoScan, type PhotoKey } from "@/components/photo-scan";
import { FrostHero, FRAME, RAIL, SQUIRCLE } from "@/components/frost-hero";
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

// the warm forest the plant page opens on (photo credit shown in the header)
const GROUND = { src: "/photos/forest/grove.jpg", by: "Ivy Tang", site: "Unsplash" };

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
  const employee = user?.role === "employee";
  // newest field photo of this plant leads the page
  // the ground photo and the reference frame follow the kind of plant
  const frame: PhotoKey = species?.kind === "tree" ? "tree" : species?.kind === "grass" ? "leaves" : "sprout";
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
      <FrostHero
        ground={GROUND.src}
        credit={<>ფოტო: <b className="font-semibold text-white">{GROUND.by}</b> · {GROUND.site}</>}
        groundClassName={cn(p.health === "dried_out" && "grayscale-[0.6] sepia-[0.5]")}
        back={`/areas/${area._id}`}
        corner={<span className="font-mono tracking-wider">{p.tagId}</span>}
        topRight={canManage && <Link href={`/plants/${p._id}/edit`} aria-label="რედაქტირება" className={SQUIRCLE}><Pencil /></Link>}
        bottomRight={canManage && <Link href={`/areas/${area._id}/labels`} aria-label="QR ეტიკეტები" className={SQUIRCLE}><QrCode /></Link>}
        title={species?.name ?? p.tagId}
        side={<>
          <p className="text-xl leading-tight font-light md:text-2xl">– {HEALTH_LABELS[p.health]}<br /><Link href={`/areas/${area._id}`} className="underline-offset-4 hover:underline">{area.name}</Link></p>
          <p className="text-xs leading-relaxed text-white/85">
            {p.lastMaintenanceAt && <>ბოლო მოვლა <b className="font-semibold text-white">{fmtDate(p.lastMaintenanceAt)}</b><br /></>}
            {/* the next open task can already be late: say so instead of listing a "next" date before the last one */}
            {p.nextMaintenanceAt && (isOverdue(p.nextMaintenanceAt)
              ? <>ვადაგასული <b className="font-semibold text-white">{fmtDate(p.nextMaintenanceAt)}</b><br /></>
              : <>შემდეგი <b className="font-semibold text-white">{fmtDate(p.nextMaintenanceAt)}</b><br /></>)}
            {area.address && <span className="inline-flex items-center gap-1"><MapPin className="size-3.5" />{area.address}</span>}
          </p>
        </>}
        frames={[
          // the crew's newest photo of this very plant fills the row; a reference photo of its kind only stands in when there is none
          heroPhoto ? null : <PhotoScan key="ref" photo={frame} align={species?.kind === "tree" ? "xMidYMid" : "xMidYMax"} className={FRAME} artClassName={cn(p.health === "dried_out" && "grayscale-[0.6] sepia-[0.5]")} />,
          heroPhoto ? (
            <a key="field" href={photoUrl(heroPhoto)} target="_blank" rel="noreferrer" className={cn(FRAME, "relative col-span-2 block")}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={photoUrl(heroPhoto)} alt={`${species?.name ?? p.tagId} — ბოლო საველე ფოტო`} className="size-full object-cover" />
              <span className="absolute bottom-2 left-2 rounded-full bg-black/45 px-2.5 py-0.5 text-[11px] font-semibold backdrop-blur-md">ბოლო საველე ფოტო</span>
            </a>
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img key="field" src="/photos/forest/canopy.jpg" alt="" className={cn(FRAME, "size-full object-cover")} />
          ),
        ]}
        rail={<>
          <Link href={`/issues/new?plantId=${p._id}`} aria-label="პრობლემის შეტყობინება" className={RAIL}><ShieldAlert className="size-5" /></Link>
          <Link href={`/areas/${area._id}`} aria-label="ტერიტორია" className={RAIL}><MapPin className="size-5" /></Link>
          {canManage && <button onClick={remove} aria-label="წაშლა" className={RAIL}><Trash2 className="size-5" /></button>}
        </>}
      >
        {species?.latinName && <p className="mt-2 text-white/75 italic">{species.latinName}</p>}
        {(p.notes || species?.notes) && <p className="mt-4 max-w-sm text-[13px] leading-relaxed text-justify text-white/85">{p.notes || species?.notes}</p>}
        {/* what the person standing at the tree came to do: their own task first, then health and problems */}
        <div className="mt-5 flex flex-wrap gap-2">
          {myTasks[0] && <Button asChild><Link href={`/tasks/${myTasks[0]._id}`}><ClipboardCheck /> ჩემი დავალება</Link></Button>}
          <HealthDialog plantId={p._id} current={p.health} onDone={reload} />
          <Button asChild variant="ghost" className="bg-white/15 text-white hover:bg-white/25 hover:text-white"><Link href={`/issues/new?plantId=${p._id}`}><ShieldAlert /> პრობლემა</Link></Button>
        </div>
      </FrostHero>

      {/* Required actions — what the employee in front of the tree needs to do */}
      <section className="mb-6">
        <h2 className="mb-3 flex items-center gap-2 text-lg font-extrabold">
          {openTasks.length ? <AlertTriangle className="size-5 text-overdue" /> : <CheckCircle2 className="size-5 text-emerald-300" />}
          საჭირო მოქმედებები
        </h2>
        {employee && !myTasks.length && openTasks.length > 0 && <p className="mb-3 text-sm text-muted-foreground">თქვენზე დავალება არ არის.</p>}
        {openTasks.length ? (
          <div className="grid gap-3 lg:grid-cols-2 [&>*]:min-w-0">
            {(employee ? myTasks : [...myTasks, ...openTasks.filter((t) => !myTasks.includes(t))]).map((t) => <TaskCard key={t._id} task={t} showAssignee={!employee} />)}
          </div>
        ) : (
          <p className="rounded-3xl bg-card p-4 text-sm text-muted-foreground">ამ მცენარეზე ღია დავალება არ არის.</p>
        )}
        {/* crews see their own work; colleagues' tasks on the same plant fold away */}
        {employee && openTasks.length > myTasks.length && (
          <details className="mt-3">
            <summary className="cursor-pointer py-2 text-sm font-semibold text-muted-foreground">სხვების დავალებები ({openTasks.length - myTasks.length})</summary>
            <div className="mt-2 grid gap-3 lg:grid-cols-2 [&>*]:min-w-0">{openTasks.filter((t) => !myTasks.includes(t)).map((t) => <TaskCard key={t._id} task={t} />)}</div>
          </details>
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
                  <span className={cn("tabular-nums text-muted-foreground", late && "font-semibold text-overdue")}>{value}</span>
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
