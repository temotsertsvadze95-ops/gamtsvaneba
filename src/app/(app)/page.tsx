"use client";
import Link from "next/link";
import { format } from "date-fns";
import { ka } from "date-fns/locale";
import {
  AlertTriangle, ArrowRight, CheckCircle2, ClipboardList, Clock, Map, QrCode, ShieldAlert, Sprout, Trees, CalendarDays, Plus, Loader2,
} from "lucide-react";
import { useApi } from "@/hooks/use-api";
import { useUser } from "@/components/user-provider";
import { ErrorBox, LoadingList, PageHeader, StatCard, Empty, MetaPills, VMeter } from "@/components/common";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { TaskCard } from "@/components/task-card";
import { TaskTypeIcon } from "@/components/task-icon";
import { fmtDate, isOverdue } from "@/lib/format";
import { cn } from "@/lib/utils";
import { HEALTH_FILL as HEALTH_COLORS, HEALTH_LABELS, HEALTH_STATUSES, TASK_TYPE_LABELS, type HealthStatus, type Role, type TaskType } from "@/lib/constants";
import type { TaskDTO } from "@/lib/types";

type EmployeeStats = {
  role: "employee";
  tasks: { overdue: number; today: number; upcoming: number; completedWeek: number };
  recentCompleted: TaskDTO[];
  upcoming: TaskDTO[];
};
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


const today = () => format(new Date(), "d MMMM", { locale: ka });
// role names short enough to share the meta pill with the date on a phone
const SHORT_ROLE: Record<Role, string> = { admin: "ადმინი", manager: "მენეჯერი", employee: "თანამშრომელი" };

/** A floating glass pane with a round notch on its right edge; a hairline ring with a sprout sits in the bite. */
function NotchedHero({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative mb-4">
      <section className="surface notch rounded-[2rem] p-5 pr-9 [--notch-y:3.25rem] md:p-8 md:pr-12">{children}</section>
      <span aria-hidden className="absolute top-[calc(3.25rem-20px)] right-[-20px] flex size-10 items-center justify-center rounded-full border border-hairline bg-white/5 backdrop-blur-md">
        <Sprout className="size-5" />
      </span>
    </div>
  );
}

export default function DashboardPage() {
  const { user } = useUser();
  const { data, error, loading } = useApi<EmployeeStats | ManagerStats>("/api/dashboard");
  const greeting = user ? `გამარჯობა, ${user.name.split(" ")[0]}` : "მთავარი";

  if (error) return <ErrorBox message={error} />;
  if (loading || !data) return (<><PageHeader title={greeting} /><LoadingList /></>);

  if (data.role === "employee") return <EmployeeHome greeting={greeting} d={data} />;

  const d = data;
  const total = d.plantCount || 1;
  return (
    <>
      <NotchedHero>
        <div className="flex gap-5">
          <div className="min-w-0 flex-1">
            <MetaPills items={[today(), user && SHORT_ROLE[user.role]]} />
            <h1 className="mt-5 text-[1.9rem] leading-[1.1] md:text-5xl">{greeting}</h1>
            <p className="mt-2 text-sm text-muted-foreground md:text-base">{d.role === "manager" ? "თქვენი ტერიტორიების მიმოხილვა" : "ორგანიზაციის მიმოხილვა"}</p>
            <div className="mt-5 flex flex-wrap gap-2">
              <Button asChild><Link href="/tasks/new"><Plus /> ახალი დავალება</Link></Button>
              <Button asChild variant="dark"><Link href="/scan"><QrCode /> სკანერი</Link></Button>
            </div>
          </div>
        </div>
        {/* plant health as a reading under a hairline rule */}
        <div className="mt-6 border-t border-hairline/60 pt-4 md:max-w-xl">
          <div className="flex items-baseline justify-between text-sm">
            <span className="font-semibold">მცენარეების მდგომარეობა</span>
            <span className="text-muted-foreground tabular-nums">{d.plantCount}</span>
          </div>
          <div className="mt-2 flex h-2.5 gap-1 overflow-hidden rounded-full">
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
      </NotchedHero>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="ტერიტორია" value={d.areaCount} icon={Map} href="/areas" />
        <StatCard label="მცენარე" value={d.plantCount} icon={Trees} href="/plants" />
        <StatCard label="ვადაგასული" value={d.tasks.overdue} icon={AlertTriangle} tone={d.tasks.overdue ? "danger" : "default"} href="/tasks?overdue=1" />
        <StatCard label="ღია პრობლემა" value={d.openIssues} icon={ShieldAlert} tone={d.openIssues ? "warn" : "default"} href="/issues" />
      </div>

      <div className="mt-4">
        <Card>
          <CardHeader><CardTitle>დავალებები</CardTitle></CardHeader>
          <CardContent>
            {/* three readings on one strip, split by hairlines (no boxes inside the card) */}
            <div className="grid grid-cols-3 divide-x divide-hairline/60 text-center">
              <Link href="/tasks?status=pending" className="px-2 py-1 hover:opacity-80"><div className="text-3xl font-semibold tabular-nums">{d.tasks.pending}</div><div className="text-[13px] text-muted-foreground">მოლოდინში</div></Link>
              <Link href="/tasks?status=in_progress" className="px-2 py-1 hover:opacity-80"><div className="text-3xl font-semibold text-sky-100 tabular-nums">{d.tasks.inProgress}</div><div className="text-[13px] text-sky-100/85">მიმდინარე</div></Link>
              <Link href="/tasks?status=completed" className="px-2 py-1 hover:opacity-80"><div className="text-3xl font-semibold text-lime tabular-nums">{d.tasks.completedWeek}</div><div className="text-[13px] text-muted-foreground">დასრულდა (7 დღე)</div></Link>
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              {Object.entries(d.openByType).map(([t, n]) => (
                <Link key={t} href={`/tasks?type=${t}&status=open`} className="inline-flex items-center gap-1.5 rounded-full border border-hairline px-4 py-2 text-sm hover:bg-white/10">
                  {TASK_TYPE_LABELS[t as TaskType]}: <b>{n}</b> <ArrowRight aria-hidden className="size-3.5 opacity-60" />
                </Link>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      <TaskLists upcoming={d.upcoming} recentCompleted={d.recentCompleted} allHref="/tasks?status=open" />
    </>
  );
}

/** Upcoming and recently completed tasks side by side */
function TaskLists({ upcoming, recentCompleted, allHref }: { upcoming: TaskDTO[]; recentCompleted: TaskDTO[]; allHref: string }) {
  return (
    <div className="mt-6 grid gap-6 lg:grid-cols-2 [&>*]:min-w-0">
      <section>
        <h2 className="display mb-3 text-base">უახლოესი დავალებები</h2>
        {upcoming.length ? <div className="space-y-3">{upcoming.slice(0, 5).map((t) => <TaskCard key={t._id} task={t} />)}{upcoming.length > 5 && <Link href={allHref} className="flex h-11 items-center justify-center gap-1 rounded-full border border-hairline text-sm font-semibold backdrop-blur-xl hover:bg-white/10">ყველა <ArrowRight className="size-4" /></Link>}</div> : <Empty title="ღია დავალებები არ არის" icon={CheckCircle2} />}
      </section>
      <section>
        <h2 className="display mb-3 text-base">ბოლოს დასრულებული</h2>
        {recentCompleted.length ? <div className="space-y-3">{recentCompleted.map((t) => <TaskCard key={t._id} task={t} />)}</div> : <Empty title="ჯერ არაფერი დასრულებულა" icon={ClipboardList} />}
      </section>
    </div>
  );
}

function EmployeeHome({ greeting, d }: { greeting: string; d: EmployeeStats }) {
  const t = d.tasks;
  // the next job is the hero: open tasks come back sorted by due date
  const { data } = useApi<{ tasks: TaskDTO[] }>("/api/tasks?mine=1&status=open");
  const next = data?.tasks[0];
  const due = t.overdue + t.today;
  return (
    <>
      <NotchedHero>
        <div className="flex gap-5">
          <div className="min-w-0 flex-1">
            <MetaPills items={[today(), greeting]} />
            <h1 className="mt-5 text-[1.9rem] leading-[1.1] md:text-5xl">{due ? <>დღეს {due} სამუშაო</> : "დღეს სამუშაო არ არის"}</h1>
            {t.overdue > 0 && <p className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-overdue/15 px-3 py-1 text-sm font-semibold text-overdue"><AlertTriangle className="size-4" /> {t.overdue} ვადაგასული</p>}
          </div>
          <div className="flex shrink-0 flex-col items-center gap-2 pt-14">
            <VMeter value={t.completedWeek} max={t.completedWeek + due} label="ამ კვირაში დასრულებული" className="h-32" />
            <span className="text-center text-xs leading-tight text-muted-foreground"><b className="font-semibold text-foreground tabular-nums">{t.completedWeek}/{t.completedWeek + due}</b><br />კვირაში</span>
          </div>
        </div>

        {/* the next job, under a hairline rule */}
        <div className="mt-5 border-t border-hairline/60 pt-4">
          {!data ? (
            <div className="flex h-16 items-center justify-center text-muted-foreground"><Loader2 className="size-5 animate-spin" /></div>
          ) : next ? (
            <Link href={`/tasks/${next._id}`} className="flex items-center gap-3">
              <TaskTypeIcon type={next.type} className="size-16 rounded-full [&_svg]:size-7" />
              <div className="min-w-0 flex-1">
                <p className="text-xs tracking-wide text-muted-foreground">შემდეგი</p>
                <p className="leading-snug font-semibold">{next.title}</p>
                <p className={cn("text-[13px] text-muted-foreground", isOverdue(next.dueDate) && "font-semibold text-red-200")}>
                  {fmtDate(next.dueDate)}{next.area && ` · ${next.area.name}`}
                </p>
              </div>
              <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground"><ArrowRight className="size-5" /></span>
            </Link>
          ) : (
            <p className="flex h-16 items-center justify-center gap-2 text-sm text-muted-foreground"><CheckCircle2 className="size-5 text-emerald-300" /> აქტიური დავალებები არ გაქვთ</p>
          )}
        </div>
      </NotchedHero>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <StatCard label="ვადაგასული" value={t.overdue} icon={AlertTriangle} tone={t.overdue ? "danger" : "default"} href="/my-tasks" />
        <StatCard label="დღეს" value={t.today} icon={Clock} tone={t.today ? "highlight" : "default"} href="/my-tasks" />
        <StatCard label="მომავალი" value={t.upcoming} icon={CalendarDays} href="/my-tasks" />
        <StatCard label="დასრულდა (7 დღე)" value={t.completedWeek} icon={CheckCircle2} tone="good" />
      </div>

      <h2 className="display mt-6 mb-3 text-base">სწრაფი მოქმედებები</h2>
      <div className="grid grid-cols-3 gap-3">
        {([
          ["/scan", "სკანერი", QrCode],
          ["/issues/new", "პრობლემის შეტყობინება", ShieldAlert],
          ["/my-tasks", "ჩემი დავალებები", ClipboardList],
        ] as const).map(([href, label, Icon]) => (
          <Link key={href} href={href} className="flex flex-col items-center gap-2 surface px-2 py-4 text-center text-[13px] leading-tight font-semibold active:scale-[0.98]">
            <span className="flex size-12 items-center justify-center rounded-full border border-hairline"><Icon className="size-6" /></span>
            {label}
          </Link>
        ))}
      </div>

      <TaskLists upcoming={d.upcoming} recentCompleted={d.recentCompleted} allHref="/my-tasks" />
    </>
  );
}
