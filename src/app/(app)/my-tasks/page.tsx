"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { isToday, isAfter, endOfDay } from "date-fns";
import { CheckCircle2, ClipboardList, QrCode } from "lucide-react";
import { useApi } from "@/hooks/use-api";
import { Empty, ErrorBox, LoadingList, PageHeader } from "@/components/common";
import { TaskCard } from "@/components/task-card";
import { Button } from "@/components/ui/button";
import type { TaskDTO } from "@/lib/types";
import { isOverdue } from "@/lib/format";
import { cn } from "@/lib/utils";

const TABS = [
  { key: "open", label: "აქტიური" },
  { key: "completed", label: "დასრულებული" },
] as const;

export default function MyTasksPage() {
  const [tab, setTab] = useState<(typeof TABS)[number]["key"]>("open");
  const { data, error, loading } = useApi<{ tasks: TaskDTO[] }>(`/api/tasks?mine=1&status=${tab}`);

  const groups = useMemo(() => {
    const tasks = data?.tasks ?? [];
    if (tab === "completed") return [{ title: "", items: tasks }];
    return [
      { title: "ვადაგადაცილებული", items: tasks.filter((t) => isOverdue(t.dueDate)) },
      { title: "დღეს", items: tasks.filter((t) => isToday(new Date(t.dueDate))) },
      { title: "მომავალი", items: tasks.filter((t) => isAfter(new Date(t.dueDate), endOfDay(new Date()))) },
    ].filter((g) => g.items.length);
  }, [data, tab]);

  return (
    <>
      <PageHeader
        title="ჩემი დავალებები"
        description="დანიშნული სამუშაოები და მოვლის გრაფიკი"
        actions={<Button asChild variant="outline"><Link href="/scan"><QrCode /> სკანირება</Link></Button>}
      />
      <div className="mb-4 inline-flex rounded-full bg-card p-1 shadow-[0_1px_2px_oklch(0.3_0.05_145/0.06)]">
        {TABS.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={cn("min-h-10 rounded-full px-5 text-sm", tab === t.key ? "bg-forest font-semibold text-forest-foreground" : "text-muted-foreground")}
          >
            {t.label}
          </button>
        ))}
      </div>
      {error && <ErrorBox message={error} />}
      {loading && !data ? (
        <LoadingList />
      ) : groups.length === 0 ? (
        <Empty icon={tab === "open" ? CheckCircle2 : ClipboardList} title={tab === "open" ? "აქტიური დავალებები არ გაქვთ" : "დასრულებული დავალებები არ არის"} />
      ) : (
        <div className="space-y-6">
          {groups.map((g) => (
            <section key={g.title}>
              {g.title && (
                <h2 className={cn("mb-3 text-lg font-extrabold", g.title === "ვადაგადაცილებული" && "text-red-700")}>
                  {g.title} <span className="text-muted-foreground">({g.items.length})</span>
                </h2>
              )}
              <div className="space-y-3">
                {g.items.map((t) => <TaskCard key={t._id} task={t} showAssignee={false} />)}
              </div>
            </section>
          ))}
        </div>
      )}
    </>
  );
}
