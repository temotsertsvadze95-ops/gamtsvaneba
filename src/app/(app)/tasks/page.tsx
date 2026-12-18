"use client";
import { useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ClipboardList, Plus, Search } from "lucide-react";
import { useApi } from "@/hooks/use-api";
import { Empty, ErrorBox, LoadingList, PageHeader } from "@/components/common";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { Button } from "@/components/ui/button";
import { TaskCard } from "@/components/task-card";
import { AssigneeSelect } from "@/components/assignee-select";
import { PRIORITIES, PRIORITY_LABELS, TASK_STATUSES, TASK_STATUS_LABELS, TASK_TYPES, TASK_TYPE_LABELS } from "@/lib/constants";
import { qs } from "@/lib/fetcher";
import type { AreaDTO, TaskDTO } from "@/lib/types";
import { useUser } from "@/components/user-provider";

export default function TasksPage() {
  const { user } = useUser();
  const sp = useSearchParams();
  const [f, setF] = useState({
    q: "",
    status: sp.get("status") ?? "open",
    type: sp.get("type") ?? "",
    priority: "",
    areaId: sp.get("areaId") ?? "",
    assigneeId: "",
    overdue: sp.get("overdue") === "1",
  });
  const areas = useApi<{ areas: AreaDTO[] }>("/api/areas");
  const { data, error, loading } = useApi<{ tasks: TaskDTO[] }>(`/api/tasks${qs({ ...f, overdue: f.overdue ? 1 : undefined })}`);

  return (
    <>
      <PageHeader title="დავალებები" description="მოვლის სამუშაოების მართვა" actions={<Button asChild><Link href="/tasks/new"><Plus /> ახალი დავალება</Link></Button>} />
      <div className="mb-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
        <div className="relative">
          <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input className="pl-9" placeholder="ძებნა" value={f.q} onChange={(e) => setF({ ...f, q: e.target.value })} />
        </div>
        <NativeSelect value={f.status} onChange={(e) => setF({ ...f, status: e.target.value })}>
          <option value="open">ღია (ყველა აქტიური)</option>
          <option value="">ყველა სტატუსი</option>
          {TASK_STATUSES.map((s) => <option key={s} value={s}>{TASK_STATUS_LABELS[s]}</option>)}
        </NativeSelect>
        <NativeSelect value={f.type} onChange={(e) => setF({ ...f, type: e.target.value })}>
          <option value="">ყველა სამუშაო</option>
          {TASK_TYPES.map((t) => <option key={t} value={t}>{TASK_TYPE_LABELS[t]}</option>)}
        </NativeSelect>
        <NativeSelect value={f.priority} onChange={(e) => setF({ ...f, priority: e.target.value })}>
          <option value="">ყველა პრიორიტეტი</option>
          {PRIORITIES.map((p) => <option key={p} value={p}>{PRIORITY_LABELS[p]}</option>)}
        </NativeSelect>
        <NativeSelect value={f.areaId} onChange={(e) => setF({ ...f, areaId: e.target.value })}>
          <option value="">ყველა ტერიტორია</option>
          {areas.data?.areas.map((a) => <option key={a._id} value={a._id}>{a.name}</option>)}
        </NativeSelect>
        {/* employees may not read the user list (403) and only see their own work anyway */}
        {user && user.role !== "employee" && <AssigneeSelect value={f.assigneeId} onChange={(assigneeId) => setF({ ...f, assigneeId })} emptyLabel="ყველა შემსრულებელი" />}
        <label className="flex h-11 items-center gap-2 rounded-xl border bg-card px-3 text-sm md:h-10">
          <input type="checkbox" checked={f.overdue} onChange={(e) => setF({ ...f, overdue: e.target.checked })} className="accent-primary" />
          მხოლოდ ვადაგადაცილებული
        </label>
      </div>
      {error && <ErrorBox message={error} />}
      {loading && !data ? <LoadingList /> : !data?.tasks.length ? <Empty icon={ClipboardList} title="დავალებები ვერ მოიძებნა" /> : (
        <div className="grid gap-2 lg:grid-cols-2">{data.tasks.map((t) => <TaskCard key={t._id} task={t} />)}</div>
      )}
    </>
  );
}
