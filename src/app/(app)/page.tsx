"use client";
import Link from "next/link";
import {
  AlertTriangle, ArrowRight, CheckCircle2, ClipboardList, Clock, Map, QrCode, ShieldAlert, Trees, CalendarDays, Plus, Loader2,
} from "lucide-react";
import { useApi } from "@/hooks/use-api";
import { useUser } from "@/components/user-provider";
import { ErrorBox, LoadingList, PageHeader, StatCard, Empty } from "@/components/common";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { TaskCard } from "@/components/task-card";
import { TaskTypeIcon } from "@/components/task-icon";
import { fmtDate, isOverdue } from "@/lib/format";
import { cn } from "@/lib/utils";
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
  healthy: "bg-lime",
  newly_planted: "bg-emerald-300",
  damaged: "bg-amber-400",
  dried_out: "bg-red-500",
};

export default function DashboardPage() {
  const { user } = useUser();
  const { data, error, loading } = useApi<EmployeeStats | ManagerStats>("/api/dashboard");
  const greeting = user ? `გამარჯობა, ${user.name.split(" ")[0]}` : "მთავარი";

  if (error) return <ErrorBox message={error} />;
  if (loading || !data) return (<><PageHeader title={greeting} /><LoadingList /></>);

  if (data.role === "employee") return <EmployeeHome greeting={greeting} t={data.tasks} />;

  const d = data;
  const total = d.plantCount || 1;
  return (
    <>
      <section className="-mx-4 mb-4 rounded-b-[2rem] bg-forest px-5 pt-4 pb-6 text-forest-foreground md:mx-0 md:rounded-[2rem] md:p-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-sm text-forest-foreground/70">{d.role === "manager" ? "თქვენი ტერიტორიების მიმოხილვა" : "ორგანიზაციის მიმოხილვა"}</p>
            <h1 className="mt-1 text-[2rem] leading-[1.08] md:text-5xl">{greeting} <ArrowRight className="inline size-7 align-[-0.1em] text-lime md:size-10" strokeWidth={2.5} /></h1>
          </div>
          <div className="flex gap-2">
            <Button asChild className="bg-white/10 text-forest-foreground hover:bg-white/15" variant="ghost"><Link href="/scan"><QrCode /> სკანერი</Link></Button>
            <Button asChild><Link href="/tasks/new"><Plus /> ახალი დავალება</Link></Button>
          </div>
        </div>
        <div className="mt-6">
          <div className="flex items-baseline justify-between text-sm">
            <span className="font-semibold">მცენარეების მდგომარეობა</span>
            <span className="text-forest-foreground/70 tabular-nums">{d.plantCount}</span>
          </div>
          <div className="mt-2 flex h-3 gap-1 overflow-hidden rounded-full">
            {HEALTH_STATUSES.filter((h) => d.health[h]).map((h) => (
              <div key={h} className={cn("rounded-full", HEALTH_COLORS[h])} style={{ width: `${((d.health[h] ?? 0) / total) * 100}%` }} />
            ))}
          </div>
          <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-sm">
            {HEALTH_STATUSES.map((h) => (
              <li key={h}>
                <Link href={`/plants?health=${h}`} className="flex items-center gap-1.5 rounded-full py-1 hover:underline">
                  <span className={cn("size-2.5 rounded-full", HEALTH_COLORS[h])} />
                  {HEALTH_LABELS[h]} <b className="tabular-nums">{d.health[h] ?? 0}</b>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="ტერიტორია" value={d.areaCount} icon={Map} href="/areas" />
        <StatCard label="მცენარე" value={d.plantCount} icon={Trees} tone="highlight" href="/plants" />
        <StatCard label="ვადაგადაცილებული დავალება" value={d.tasks.overdue} icon={AlertTriangle} tone={d.tasks.overdue ? "danger" : "default"} href="/tasks?overdue=1" />
        <StatCard label="ღია პრობლემა" value={d.openIssues} icon={ShieldAlert} tone={d.openIssues ? "warn" : "default"} href="/issues" />
      </div>

      <div className="mt-4">
        <Card>
          <CardHeader><CardTitle>დავალებები</CardTitle></CardHeader>
          <CardContent>
            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="rounded-2xl bg-muted p-3"><div className="text-3xl font-extrabold tabular-nums">{d.tasks.pending}</div><div className="text-[13px] text-muted-foreground">მოლოდინში</div></div>
              <div className="rounded-2xl bg-sky-100 p-3"><div className="text-3xl font-extrabold text-sky-900 tabular-nums">{d.tasks.inProgress}</div><div className="text-[13px] text-sky-900/80">მიმდინარე</div></div>
              <div className="rounded-2xl bg-forest p-3 text-forest-foreground"><div className="text-3xl font-extrabold text-lime tabular-nums">{d.tasks.completedWeek}</div><div className="text-[13px] text-forest-foreground/75">დასრულდა (7 დღე)</div></div>
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              {Object.entries(d.openByType).map(([t, n]) => (
                <Link key={t} href={`/tasks?type=${t}&status=open`} className="rounded-full bg-secondary px-4 py-2 text-sm hover:bg-accent">
                  {TASK_TYPE_LABELS[t as TaskType]}: <b>{n}</b>
                </Link>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <section>
          <h2 className="mb-3 text-lg font-extrabold">უახლოესი დავალებები</h2>
          {d.upcoming.length ? <div className="space-y-3">{d.upcoming.map((t) => <TaskCard key={t._id} task={t} />)}</div> : <Empty title="ღია დავალებები არ არის" icon={CheckCircle2} />}
        </section>
        <section>
          <h2 className="mb-3 text-lg font-extrabold">ბოლოს დასრულებული</h2>
          {d.recentCompleted.length ? <div className="space-y-3">{d.recentCompleted.map((t) => <TaskCard key={t._id} task={t} />)}</div> : <Empty title="ჯერ არაფერი დასრულებულა" icon={ClipboardList} />}
        </section>
      </div>
    </>
  );
}

function EmployeeHome({ greeting, t }: { greeting: string; t: EmployeeStats["tasks"] }) {
  // the next job is the hero: open tasks come back sorted by due date
  const { data } = useApi<{ tasks: TaskDTO[] }>("/api/tasks?mine=1&status=open");
  const next = data?.tasks[0];
  const due = t.overdue + t.today;
  return (
    <>
      <section className="-mx-4 mb-4 rounded-b-[2rem] bg-forest px-5 pt-3 pb-5 text-forest-foreground md:mx-0 md:rounded-[2rem] md:p-8">
        <p className="text-sm text-forest-foreground/70">{greeting}</p>
        <h1 className="mt-1 text-[2.1rem] leading-[1.06] md:text-5xl">
          {due ? <>დღეს {due} სამუშაო</> : "დღეს სამუშაო არ არის"} <ArrowRight className="inline size-7 align-[-0.1em] text-lime md:size-10" strokeWidth={2.5} />
        </h1>
        {t.overdue > 0 && <p className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-red-500/20 px-3 py-1 text-sm font-medium text-red-100"><AlertTriangle className="size-4" /> {t.overdue} ვადაგადაცილებული</p>}

        <div className="mt-5 rounded-3xl bg-card p-3 text-card-foreground">
          {!data ? (
            <div className="flex h-16 items-center justify-center text-muted-foreground"><Loader2 className="size-5 animate-spin" /></div>
          ) : next ? (
            <Link href={`/tasks/${next._id}`} className="flex items-center gap-3">
              <TaskTypeIcon type={next.type} className="size-16 rounded-2xl [&_svg]:size-7" />
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold tracking-wide text-muted-foreground">შემდეგი</p>
                <p className="leading-snug font-bold">{next.title}</p>
                <p className={cn("text-[13px] text-muted-foreground", isOverdue(next.dueDate) && "font-semibold text-red-700")}>
                  {fmtDate(next.dueDate)}{next.area && ` · ${next.area.name}`}
                </p>
              </div>
              <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-lime text-lime-foreground"><ArrowRight className="size-5" /></span>
            </Link>
          ) : (
            <p className="flex h-16 items-center justify-center gap-2 text-sm text-muted-foreground"><CheckCircle2 className="size-5 text-emerald-700" /> აქტიური დავალებები არ გაქვთ</p>
          )}
        </div>
      </section>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <StatCard label="ვადაგასული" value={t.overdue} icon={AlertTriangle} tone={t.overdue ? "danger" : "default"} href="/my-tasks" />
        <StatCard label="დღეს" value={t.today} icon={Clock} tone={t.today ? "highlight" : "default"} href="/my-tasks" />
        <StatCard label="მომავალი" value={t.upcoming} icon={CalendarDays} href="/my-tasks" />
        <StatCard label="დასრულდა (7 დღე)" value={t.completedWeek} icon={CheckCircle2} tone="good" />
      </div>

      <h2 className="mt-6 mb-3 text-lg font-extrabold">სწრაფი მოქმედებები</h2>
      <div className="grid grid-cols-3 gap-3">
        {([
          ["/scan", "QR სკანირება", QrCode],
          ["/issues/new", "პრობლემის შეტყობინება", ShieldAlert],
          ["/my-tasks", "ჩემი დავალებები", ClipboardList],
        ] as const).map(([href, label, Icon]) => (
          <Link key={href} href={href} className="flex flex-col items-center gap-2 rounded-3xl bg-card px-2 py-4 text-center text-[13px] leading-tight font-semibold shadow-[0_1px_2px_oklch(0.3_0.05_145/0.06)] active:scale-[0.98]">
            <span className="flex size-12 items-center justify-center rounded-full bg-forest text-lime"><Icon className="size-6" /></span>
            {label}
          </Link>
        ))}
      </div>
    </>
  );
}
