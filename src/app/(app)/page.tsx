"use client";
import Link from "next/link";
import {
  AlertTriangle, CheckCircle2, ClipboardList, Clock, Map, QrCode, ShieldAlert, Trees, CalendarDays, Plus,
} from "lucide-react";
import { useApi } from "@/hooks/use-api";
import { useUser } from "@/components/user-provider";
import { ErrorBox, LoadingList, PageHeader, StatCard, Empty } from "@/components/common";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { TaskCard } from "@/components/task-card";
import { HEALTH_LABELS, HEALTH_STATUSES, TASK_TYPE_LABELS, type HealthStatus, type TaskType } from "@/lib/constants";
import type { TaskDTO } from "@/lib/types";

type EmployeeStats = { role: "employee"; tasks: { overdue: number; today: number; upcoming: number; completedWeek: number } };
type ManagerStats = {
  role: "admin" | "manager";
  areaCount: number;
  plantCount: number;
  health: Partial<Record<HealthStatus, number>>;
  tasks: { pending: number; inProgress: number; overdue: number; completedWeek: number };
  openIssues: number;
  openByType: Partial<Record<TaskType, number>>;
  recentCompleted: TaskDTO[];
  upcoming: TaskDTO[];
};

const HEALTH_COLORS: Record<HealthStatus, string> = {
  healthy: "bg-emerald-500",
  newly_planted: "bg-lime-400",
  damaged: "bg-amber-400",
  dried_out: "bg-red-500",
};

export default function DashboardPage() {
  const { user } = useUser();
  const { data, error, loading } = useApi<EmployeeStats | ManagerStats>("/api/dashboard");
  const greeting = user ? `გამარჯობა, ${user.name.split(" ")[0]}` : "მთავარი";

  if (error) return <ErrorBox message={error} />;
  if (loading || !data) return (<><PageHeader title={greeting} /><LoadingList /></>);

  if (data.role === "employee") {
    const t = data.tasks;
    return (
      <>
        <PageHeader title={greeting} description="დღევანდელი სამუშაოს მიმოხილვა" />
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          <StatCard label="ვადაგადაცილებული" value={t.overdue} icon={AlertTriangle} tone={t.overdue ? "danger" : "default"} href="/my-tasks" />
          <StatCard label="დღეს" value={t.today} icon={Clock} tone="warn" href="/my-tasks" />
          <StatCard label="მომავალი" value={t.upcoming} icon={CalendarDays} href="/my-tasks" />
          <StatCard label="დასრულდა (7 დღე)" value={t.completedWeek} icon={CheckCircle2} tone="good" />
        </div>
        <div className="mt-6 grid gap-3 sm:grid-cols-3">
          <Button asChild size="lg" className="h-16 text-base"><Link href="/my-tasks"><ClipboardList /> ჩემი დავალებები</Link></Button>
          <Button asChild size="lg" variant="outline" className="h-16 text-base"><Link href="/scan"><QrCode /> QR სკანირება</Link></Button>
          <Button asChild size="lg" variant="outline" className="h-16 text-base"><Link href="/issues/new"><ShieldAlert /> პრობლემის შეტყობინება</Link></Button>
        </div>
      </>
    );
  }

  const d = data;
  const total = d.plantCount || 1;
  return (
    <>
      <PageHeader
        title={greeting}
        description={d.role === "manager" ? "თქვენი ტერიტორიების მიმოხილვა" : "ორგანიზაციის მიმოხილვა"}
        actions={
          <>
            <Button asChild variant="outline"><Link href="/scan"><QrCode /> სკანერი</Link></Button>
            <Button asChild><Link href="/tasks/new"><Plus /> ახალი დავალება</Link></Button>
          </>
        }
      />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="ტერიტორია" value={d.areaCount} icon={Map} href="/areas" />
        <StatCard label="მცენარე" value={d.plantCount} icon={Trees} tone="good" href="/plants" />
        <StatCard label="ვადაგადაცილებული დავალება" value={d.tasks.overdue} icon={AlertTriangle} tone={d.tasks.overdue ? "danger" : "default"} href="/tasks?overdue=1" />
        <StatCard label="ღია პრობლემა" value={d.openIssues} icon={ShieldAlert} tone={d.openIssues ? "warn" : "default"} href="/issues" />
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-1">
          <CardHeader><CardTitle>მცენარეების მდგომარეობა</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div className="flex h-3 overflow-hidden rounded-full bg-muted">
              {HEALTH_STATUSES.map((h) => (
                <div key={h} className={HEALTH_COLORS[h]} style={{ width: `${((d.health[h] ?? 0) / total) * 100}%` }} />
              ))}
            </div>
            <ul className="space-y-2 text-sm">
              {HEALTH_STATUSES.map((h) => (
                <li key={h}>
                  <Link href={`/plants?health=${h}`} className="flex items-center justify-between hover:underline">
                    <span className="flex items-center gap-2"><span className={`size-2.5 rounded-full ${HEALTH_COLORS[h]}`} />{HEALTH_LABELS[h]}</span>
                    <span className="font-medium">{d.health[h] ?? 0}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader><CardTitle>დავალებები</CardTitle></CardHeader>
          <CardContent>
            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="rounded-lg bg-muted p-3"><div className="text-2xl font-semibold">{d.tasks.pending}</div><div className="text-xs text-muted-foreground">მოლოდინში</div></div>
              <div className="rounded-lg bg-sky-50 p-3"><div className="text-2xl font-semibold text-sky-800">{d.tasks.inProgress}</div><div className="text-xs text-muted-foreground">მიმდინარე</div></div>
              <div className="rounded-lg bg-emerald-50 p-3"><div className="text-2xl font-semibold text-emerald-800">{d.tasks.completedWeek}</div><div className="text-xs text-muted-foreground">დასრულდა (7 დღე)</div></div>
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              {Object.entries(d.openByType).map(([t, n]) => (
                <Link key={t} href={`/tasks?type=${t}&status=open`} className="rounded-full border px-3 py-1 text-xs hover:bg-accent">
                  {TASK_TYPE_LABELS[t as TaskType]}: <b>{n}</b>
                </Link>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <section>
          <h2 className="mb-3 font-semibold">უახლოესი დავალებები</h2>
          {d.upcoming.length ? <div className="space-y-2">{d.upcoming.map((t) => <TaskCard key={t._id} task={t} />)}</div> : <Empty title="ღია დავალებები არ არის" icon={CheckCircle2} />}
        </section>
        <section>
          <h2 className="mb-3 font-semibold">ბოლოს დასრულებული</h2>
          {d.recentCompleted.length ? <div className="space-y-2">{d.recentCompleted.map((t) => <TaskCard key={t._id} task={t} />)}</div> : <Empty title="ჯერ არაფერი დასრულებულა" icon={ClipboardList} />}
        </section>
      </div>
    </>
  );
}
