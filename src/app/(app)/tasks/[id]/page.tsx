"use client";
import { useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Camera, CalendarClock, CheckCircle2, MapPin, Navigation, Pencil, Play, Repeat, RotateCcw, Trash2, TreeDeciduous, User } from "lucide-react";
import { toast } from "sonner";
import { useApi } from "@/hooks/use-api";
import { ErrorBox, Field, LoadingList, PriorityBadge, Spinner, StatusBadge } from "@/components/common";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { NativeSelect } from "@/components/ui/native-select";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { PhotoGallery, PhotoPicker } from "@/components/photos";
import { TaskTypeIcon } from "@/components/task-icon";
import { AssigneeSelect } from "@/components/assignee-select";
import { MapView } from "@/components/map";
import { useUser } from "@/components/user-provider";
import { api } from "@/lib/fetcher";
import { HEALTH_LABELS, HEALTH_STATUSES, PRIORITIES, PRIORITY_LABELS, TASK_TYPE_LABELS, type HealthStatus, type Priority } from "@/lib/constants";
import { fmtDate, fmtDateTime, isOverdue, toInputDate } from "@/lib/format";
import type { GeoPoint, TaskDTO } from "@/lib/types";
import { cn } from "@/lib/utils";
import { PlantArt } from "@/components/plant-art";
import { useConfirm } from "@/components/confirm";

type Resp = {
  task: TaskDTO & { area: { _id: string; name: string; code: string; address: string; location?: GeoPoint | null } };
  creator: { _id: string; name: string } | null;
  canManage: boolean;
  isAssignee: boolean;
};

export default function TaskDetailPage() {
  const [ask, confirmDialog] = useConfirm();
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { refresh: refreshUser } = useUser();
  const { data, error, reload } = useApi<Resp>(`/api/tasks/${id}`);
  const [photos, setPhotos] = useState<string[]>([]);
  const [note, setNote] = useState("");
  const [health, setHealth] = useState<HealthStatus | "">("");
  const [busy, setBusy] = useState(false);
  const [justDone, setJustDone] = useState(0); // photo count of the completion made on this visit

  if (error) return <ErrorBox message={error} />;
  if (!data) return <LoadingList />;
  const { task: t, creator, canManage, isAssignee } = data;
  const overdue = t.status !== "completed" && isOverdue(t.dueDate);
  const canWork = isAssignee || canManage || !t.assigneeId;

  async function setStatus(status: "pending" | "in_progress" | "completed") {
    if (status === "completed" && !photos.length) return toast.error("დასრულებისთვის ატვირთეთ მინიმუმ ერთი ფოტო");
    setBusy(true);
    try {
      await api(`/api/tasks/${id}/status`, {
        json: { status, note: note || undefined, photoIds: status === "completed" ? photos : undefined, plantHealth: health || undefined },
      });
      if (status === "completed") {
        setJustDone(photos.length);
        window.scrollTo({ top: 0, behavior: "smooth" });
      } else {
        setJustDone(0);
        toast.success("სტატუსი განახლდა");
      }
      setPhotos([]);
      setNote("");
      reload();
      refreshUser();
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (!(await ask({ title: "წავშალოთ დავალება?", description: "ფოტოები და ისტორია დავალებასთან ერთად წაიშლება." }))) return;
    try {
      await api(`/api/tasks/${id}`, { method: "DELETE" });
      router.push("/tasks");
    } catch (e) {
      toast.error((e as Error).message);
    }
  }

  const mapsUrl = t.area.location ? `https://www.google.com/maps/dir/?api=1&destination=${t.area.location.lat},${t.area.location.lng}` : null;

  return (
    <>
      {confirmDialog}
      <section className="-mx-4 mb-4 rounded-b-[2rem] border-b border-white/10 bg-black/25 backdrop-blur-xl px-5 pt-2 pb-5 text-forest-foreground md:mx-0 md:rounded-[2rem] md:p-8">
        <div className="flex items-center gap-2">
          <Link href={canManage ? "/tasks" : "/my-tasks"} aria-label="უკან" className="flex size-11 items-center justify-center rounded-full bg-white/10 hover:bg-white/15"><ArrowLeft className="size-5" /></Link>
          <div className="flex flex-1 flex-wrap justify-center gap-1.5">
            <StatusBadge status={t.status} />
            {t.priority !== "low" && <PriorityBadge priority={t.priority} />}
            {t.scheduleId && <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-0.5 text-xs"><Repeat className="size-3" /> განმეორებადი</span>}
          </div>
          {canManage ? (
            <div className="flex gap-1.5">
              <EditTaskDialog task={t} onSaved={reload} />
              <button onClick={remove} aria-label="წაშლა" className="flex size-11 items-center justify-center rounded-full bg-white/10 hover:bg-white/15"><Trash2 className="size-5" /></button>
            </div>
          ) : <span className="size-11" />}
        </div>
        <div className="mt-5 flex items-start gap-3">
          <TaskTypeIcon type={t.type} className="size-14 rounded-2xl [&_svg]:size-7" />
          <h1 className="text-[1.75rem] leading-[1.1] md:text-4xl">{t.title}</h1>
        </div>
        <div className="mt-5 grid grid-cols-2 gap-2">
          <div className={cn("rounded-2xl border border-transparent bg-white/10 p-3", overdue && "border-overdue/45 bg-overdue/10")}>
            <div className="text-xl font-extrabold tabular-nums">{fmtDate(t.dueDate)}</div>
            <div className={cn("flex items-center gap-1 text-[13px] text-forest-foreground/75", overdue && "font-semibold text-overdue")}><CalendarClock className="size-3.5" /> {overdue ? "ვადაგასული" : "ვადა"}</div>
          </div>
          <div className="rounded-2xl bg-white/10 p-3">
            <div className="text-xl font-extrabold tabular-nums">{t.status === "completed" ? t.photoIds.length : photos.length}<span className="text-forest-foreground/60">/5</span></div>
            <div className="flex items-center gap-1 text-[13px] text-forest-foreground/75"><Camera className="size-3.5" /> ფოტო</div>
          </div>
        </div>
      </section>

      {justDone > 0 && t.status === "completed" && (
        <div role="status" className="relative mb-4 overflow-hidden rounded-3xl bg-primary p-5 pr-28 text-primary-foreground">
          <PlantArt kind="sprig" className="absolute -right-2 -bottom-6 h-40 w-28" />
          <span className="flex size-12 items-center justify-center rounded-full border border-primary-foreground/30"><CheckCircle2 className="size-7" /></span>
          <p className="mt-3 text-2xl leading-tight font-extrabold">დავალება დასრულდა</p>
          <p className="mt-1 text-sm">ფოტო-დადასტურება შენახულია: {justDone} ფოტო.</p>
          <Button asChild size="lg" variant="outline" className="mt-4 w-full border-primary-foreground/40 text-primary-foreground hover:bg-primary-foreground/10 sm:w-auto">
            <Link href={canManage ? "/tasks" : "/my-tasks"}>{canManage ? "დავალებები" : "ჩემი დავალებები"} <ArrowRight /></Link>
          </Button>
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-3 [&>*]:min-w-0">
        <div className="flex flex-col gap-4 lg:col-span-2">
          <Card>
            <CardContent className="space-y-4">
              <dl className="grid gap-3 text-sm sm:grid-cols-2">
                <div className="flex items-start gap-2"><User className="mt-0.5 size-4 text-muted-foreground" /><div><dt className="text-xs text-muted-foreground">შემსრულებელი</dt><dd>{t.assignee?.name ?? "დაუნიშნავი"}</dd></div></div>
                <div className="flex items-start gap-2"><MapPin className="mt-0.5 size-4 text-muted-foreground" /><div><dt className="text-xs text-muted-foreground">ტერიტორია</dt><dd><Link className="underline" href={`/areas/${t.area._id}`}>{t.area.name}</Link>{t.area.address && <span className="block text-xs text-muted-foreground">{t.area.address}</span>}</dd></div></div>
                {t.plant && <div className="flex items-start gap-2"><TreeDeciduous className="mt-0.5 size-4 text-muted-foreground" /><div><dt className="text-xs text-muted-foreground">მცენარე</dt><dd><Link className="font-mono underline" href={`/plants/${t.plant._id}`}>{t.plant.tagId}</Link> {t.plant.speciesName}</dd></div></div>}
              </dl>
              {t.notes && <div className="rounded-lg bg-muted p-3 text-sm whitespace-pre-line">{t.notes}</div>}
              <p className="text-xs text-muted-foreground">შექმნა: {creator?.name ?? "—"} · {fmtDateTime(t.createdAt)}{t.startedAt && ` · დაიწყო: ${fmtDateTime(t.startedAt)}`}</p>
            </CardContent>
          </Card>
        {t.status === "completed" ? (
          <Card className="max-lg:order-first">
            <CardHeader><CardTitle className="flex items-center gap-2 text-emerald-300"><CheckCircle2 className="size-5" /> დასრულებულია {fmtDateTime(t.completedAt)}</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              {t.completionNote && <p className="text-sm whitespace-pre-line">{t.completionNote}</p>}
              <PhotoGallery ids={t.photoIds} />
              {canManage && <Button variant="outline" onClick={async () => { if (await ask({ title: "გავხსნათ დავალება ხელახლა?", description: "დავალება მოლოდინში დაბრუნდება. ატვირთული ფოტოები შენარჩუნდება.", confirmLabel: "ხელახლა გახსნა" })) void setStatus("pending"); }} disabled={busy}><RotateCcw /> ხელახლა გახსნა</Button>}
            </CardContent>
          </Card>
        ) : canWork ? (
          <Card className="border-foreground/80 max-lg:order-first">
            <CardHeader><CardTitle>შესრულება</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              {t.status === "pending" && (
                <Button size="lg" className="w-full sm:w-auto" onClick={() => setStatus("in_progress")} disabled={busy}>
                  <Play /> სამუშაოს დაწყება
                </Button>
              )}
              <Field label="ფოტო-დადასტურება (სავალდებულო)">
                <PhotoPicker value={photos} onChange={setPhotos} max={5} label="ფოტოს გადაღება" primary={t.status !== "pending" && !photos.length} />
              </Field>
              {t.plant && t.type !== "replacement" && (
                <Field label="მცენარის მდგომარეობა (არასავალდებულო)">
                  <NativeSelect value={health} onChange={(e) => setHealth(e.target.value as HealthStatus | "")}>
                    <option value="">— არ შეცვლილა —</option>
                    {HEALTH_STATUSES.map((h) => <option key={h} value={h}>{HEALTH_LABELS[h]}</option>)}
                  </NativeSelect>
                </Field>
              )}
              <Field label="კომენტარი">
                <Textarea value={note} onChange={(e) => setNote(e.target.value)} placeholder="რა გაკეთდა?" />
              </Field>
              <Button size="lg" className="w-full sm:w-auto" onClick={() => setStatus("completed")} disabled={busy || !photos.length}>
                {busy ? <Spinner /> : <CheckCircle2 />} დასრულებულად მონიშვნა
              </Button>
              {!photos.length && <p className="text-sm text-muted-foreground">დასასრულებლად საჭიროა მინიმუმ ერთი ფოტო.</p>}
            </CardContent>
          </Card>
        ) : null}
        </div>
        <div className="space-y-2">
          {t.area.location && <MapView markers={[{ id: t._id, ...t.area.location, label: t.area.name }]} height={200} />}
          {mapsUrl && <Button asChild variant="outline" className="w-full"><a href={mapsUrl} target="_blank" rel="noreferrer"><Navigation /> მარშრუტი</a></Button>}
        </div>
      </div>
    </>
  );
}

function EditTaskDialog({ task, onSaved }: { task: TaskDTO; onSaved: () => void }) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [f, setF] = useState({
    title: task.title, dueDate: toInputDate(task.dueDate), priority: task.priority as Priority, assigneeId: task.assigneeId ?? "", notes: task.notes ?? "",
  });
  async function save() {
    setBusy(true);
    try {
      await api(`/api/tasks/${task._id}`, { method: "PATCH", json: { ...f, assigneeId: f.assigneeId || null } });
      toast.success("შენახულია");
      setOpen(false);
      onSaved();
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild><button aria-label="რედაქტირება" className="flex size-11 items-center justify-center rounded-full bg-white/10 hover:bg-white/15"><Pencil className="size-5" /></button></DialogTrigger>
      <DialogContent>
        <DialogHeader><DialogTitle>დავალების რედაქტირება</DialogTitle></DialogHeader>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="სათაური" className="sm:col-span-2"><Input value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} /></Field>
          <Field label="ვადა"><Input type="date" value={f.dueDate} onChange={(e) => setF({ ...f, dueDate: e.target.value })} /></Field>
          <Field label="პრიორიტეტი">
            <NativeSelect value={f.priority} onChange={(e) => setF({ ...f, priority: e.target.value as Priority })}>
              {PRIORITIES.map((p) => <option key={p} value={p}>{PRIORITY_LABELS[p]}</option>)}
            </NativeSelect>
          </Field>
          <Field label="შემსრულებელი" className="sm:col-span-2"><AssigneeSelect value={f.assigneeId} onChange={(assigneeId) => setF({ ...f, assigneeId })} /></Field>
          <Field label="შენიშვნა" className="sm:col-span-2"><Textarea value={f.notes} onChange={(e) => setF({ ...f, notes: e.target.value })} /></Field>
        </div>
        <p className="text-xs text-muted-foreground">სამუშაო: {TASK_TYPE_LABELS[task.type]}</p>
        <DialogFooter><Button onClick={save} disabled={busy}>{busy && <Spinner />} შენახვა</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
