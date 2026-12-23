"use client";
import { useState } from "react";
import Link from "next/link";
import { CheckCircle2, ClipboardPlus, MapPin, Plus, RotateCcw, ShieldAlert, TreeDeciduous } from "lucide-react";
import { toast } from "sonner";
import { useApi } from "@/hooks/use-api";
import { useUser } from "@/components/user-provider";
import { Empty, ErrorBox, Field, LoadingList, PageHeader, Spinner } from "@/components/common";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { PhotoGallery } from "@/components/photos";
import { AssigneeSelect } from "@/components/assignee-select";
import { api } from "@/lib/fetcher";
import { ISSUE_STATUS_LABELS, PRIORITIES, PRIORITY_LABELS, TASK_TYPES, TASK_TYPE_LABELS, type Priority, type TaskType } from "@/lib/constants";
import { fmtAgo, toInputDate } from "@/lib/format";
import type { IssueDTO } from "@/lib/types";
import { cn } from "@/lib/utils";

export default function IssuesPage() {
  const { canManage } = useUser();
  const [status, setStatus] = useState("open");
  const { data, error, loading, reload } = useApi<{ issues: IssueDTO[] }>(`/api/issues${status ? `?status=${status}` : ""}`);

  async function setIssueStatus(i: IssueDTO, s: "open" | "resolved") {
    try {
      await api(`/api/issues/${i._id}`, { method: "PATCH", json: { status: s } });
      reload();
      if (s === "resolved") toast.success("პრობლემა მოგვარებულად მოინიშნა", { action: { label: "დაბრუნება", onClick: () => setIssueStatus(i, "open") } });
    } catch (e) {
      toast.error((e as Error).message);
    }
  }

  return (
    <>
      <PageHeader photo="glossy"
        title="პრობლემები"
        description={canManage ? "თანამშრომლების მიერ შეტყობინებული პრობლემები" : "თქვენ მიერ შეტყობინებული პრობლემები"}
        actions={<Button asChild><Link href="/issues/new"><Plus /> პრობლემის დამატება</Link></Button>}
      />
      <div className="mb-4 inline-flex rounded-full border border-white/12 bg-card p-1 backdrop-blur-md">
        {[["open", "ღია"], ["resolved", "მოგვარებული"], ["", "ყველა"]].map(([k, l]) => (
          <button key={k} onClick={() => setStatus(k)} className={cn("min-h-10 rounded-full px-4 text-sm", status === k ? "bg-white font-semibold text-forest" : "text-muted-foreground")}>{l}</button>
        ))}
      </div>
      {error && <ErrorBox message={error} />}
      {loading && !data ? <LoadingList /> : !data?.issues.length ? <Empty icon={ShieldAlert} title="პრობლემები არ არის">
          დაზიანებული ხე, გატეხილი სარწყავი ან ნაგავი? <Link href="/issues/new" className="font-semibold text-foreground underline underline-offset-4">დაამატეთ პრობლემა</Link>
        </Empty> : (
        <div className="space-y-3">
          {data.issues.map((i) => (
            <div key={i._id} className="surface p-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
                  <span className="inline-flex items-center gap-1"><MapPin className="size-3.5" /><Link className="underline" href={`/areas/${i.areaId}`}>{i.area?.name}</Link></span>
                  {i.plant && <span className="inline-flex items-center gap-1"><TreeDeciduous className="size-3.5" /><Link className="font-mono underline" href={`/plants/${i.plant._id}`}>{i.plant.tagId}</Link></span>}
                  <span>{i.reporter?.name} · {fmtAgo(i.createdAt)}</span>
                </div>
                <Badge variant={i.status === "open" ? "amber" : "green"}>{ISSUE_STATUS_LABELS[i.status]}</Badge>
              </div>
              <p className="mt-2 whitespace-pre-line">{i.description}</p>
              <div className="mt-2"><PhotoGallery ids={i.photoIds} /></div>
              {canManage && (
                <div className="mt-3 flex flex-wrap gap-2">
                  {i.taskId ? (
                    <Button asChild size="sm" variant="outline"><Link href={`/tasks/${i.taskId}`}>დავალების ნახვა</Link></Button>
                  ) : i.status === "open" && (
                    <IssueTaskDialog issue={i} onDone={reload} />
                  )}
                  {i.status === "open" ? (
                    <Button size="sm" variant="outline" onClick={() => setIssueStatus(i, "resolved")}><CheckCircle2 /> მოგვარებულია</Button>
                  ) : (
                    <Button size="sm" variant="ghost" onClick={() => setIssueStatus(i, "open")}><RotateCcw /> ხელახლა გახსნა</Button>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </>
  );
}

function IssueTaskDialog({ issue, onDone }: { issue: IssueDTO; onDone: () => void }) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [f, setF] = useState({ type: (issue.plantId ? "inspection" : "inspection") as TaskType, priority: "high" as Priority, dueDate: toInputDate(new Date()), assigneeId: "" });
  async function submit() {
    setBusy(true);
    try {
      await api(`/api/issues/${issue._id}/task`, { json: { ...f, assigneeId: f.assigneeId || null } });
      toast.success("დავალება შეიქმნა");
      setOpen(false);
      onDone();
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild><Button size="sm"><ClipboardPlus /> დავალების შექმნა</Button></DialogTrigger>
      <DialogContent>
        <DialogHeader><DialogTitle>დავალება პრობლემიდან</DialogTitle></DialogHeader>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="სამუშაო">
            <NativeSelect value={f.type} onChange={(e) => setF({ ...f, type: e.target.value as TaskType })}>
              {TASK_TYPES.map((t) => <option key={t} value={t}>{TASK_TYPE_LABELS[t]}</option>)}
            </NativeSelect>
          </Field>
          <Field label="პრიორიტეტი">
            <NativeSelect value={f.priority} onChange={(e) => setF({ ...f, priority: e.target.value as Priority })}>
              {PRIORITIES.map((p) => <option key={p} value={p}>{PRIORITY_LABELS[p]}</option>)}
            </NativeSelect>
          </Field>
          <Field label="ვადა"><Input type="date" value={f.dueDate} onChange={(e) => setF({ ...f, dueDate: e.target.value })} /></Field>
          <Field label="შემსრულებელი"><AssigneeSelect value={f.assigneeId} onChange={(assigneeId) => setF({ ...f, assigneeId })} /></Field>
        </div>
        <p className="text-xs text-muted-foreground">დავალების დასრულებისას პრობლემა ავტომატურად მოგვარებულად მოინიშნება.</p>
        <DialogFooter><Button onClick={submit} disabled={busy}>{busy && <Spinner />} შექმნა</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
