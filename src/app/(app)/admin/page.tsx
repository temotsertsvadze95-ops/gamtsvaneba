"use client";
import { useState } from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { useApi } from "@/hooks/use-api";
import { ErrorBox, LoadingList } from "@/components/common";
import { cn } from "@/lib/utils";
import { fmtAgo } from "@/lib/format";

type Stat = {
  name: string; label: string; group: string | null; count: number; last7: number | null;
  newest: string | null; groups: { value: string; count: number }[]; sizeBytes: number | null;
};

const fmtBytes = (b: number) => (b < 1024 ? `${b} B` : b < 1024 ** 2 ? `${(b / 1024).toFixed(1)} KB` : `${(b / 1024 ** 2).toFixed(1)} MB`);

// segmented filter over the collection panes
const SECTIONS = { all: "ყველა", data: "მონაცემები", people: "ხალხი", system: "სისტემა" } as const;
type Section = keyof typeof SECTIONS;
const SECTION_OF: Record<string, Section> = {
  users: "people", invites: "people", sessions: "people", notifications: "people",
  counters: "system", "photos.files": "system",
};
const sectionOf = (name: string): Section => SECTION_OF[name] ?? "data";

export default function AdminPage() {
  const { data, error } = useApi<{ store: string; collections: Stat[] }>("/api/admin/stats");
  const [section, setSection] = useState<Section>("all");
  const all = data?.collections ?? [];
  const shown = section === "all" ? all : all.filter((c) => sectionOf(c.name) === section);
  const total = all.reduce((s, c) => s + c.count, 0);
  const week = all.reduce((s, c) => s + (c.last7 ?? 0), 0);
  const size = all.reduce((s, c) => s + (c.sizeBytes ?? 0), 0);

  return (
    <>
      <section className="glass-pane mb-5 p-5 md:p-6">
        <div className="flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
          <div className="min-w-0">
            <h1 className="text-2xl leading-tight md:text-3xl">ადმინ პანელი</h1>
            <p className="mt-1 text-sm text-muted-foreground">ბაზის კოლექციები: სტატისტიკა, ნახვა, დამატება, რედაქტირება და წაშლა</p>
          </div>
          <div role="group" aria-label="კოლექციების ჯგუფი" className="glass-chip grid grid-cols-2 gap-1 rounded-[1.4rem] p-1 sm:flex sm:w-fit sm:rounded-full">
            {(Object.keys(SECTIONS) as Section[]).map((k) => (
              <button
                key={k}
                aria-pressed={section === k}
                onClick={() => setSection(k)}
                className={cn(
                  "h-9 shrink-0 rounded-full border border-transparent px-3 text-[13px] font-semibold transition-colors md:px-4 md:text-sm",
                  section === k ? "glass-lit" : "text-muted-foreground hover:text-foreground"
                )}
              >
                {SECTIONS[k]}
              </button>
            ))}
          </div>
        </div>
        {data && (
          <dl className="mt-5 grid grid-cols-2 gap-2.5 md:grid-cols-4">
            {[
              ["კოლექცია", all.length],
              ["ჩანაწერი სულ", total.toLocaleString()],
              ["დაემატა 7 დღეში", `+${week.toLocaleString()}`],
              [data.store === "mongodb" ? "ზომა · MongoDB" : `საცავი · ${data.store}`, data.store === "mongodb" ? fmtBytes(size) : "—"],
            ].map(([label, value], i) => (
              <div key={label} className={cn("rounded-2xl px-4 py-3", i === 2 ? "glass-lit" : "glass-chip")}>
                <dd className="text-2xl leading-none font-semibold tracking-tight tabular-nums md:text-[1.75rem]">{value}</dd>
                <dt className="mt-1.5 text-[13px] text-foreground/75">{label}</dt>
              </div>
            ))}
          </dl>
        )}
      </section>

      {error && <ErrorBox message={error} />}
      {!data ? !error && <LoadingList /> : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3 [&>*]:min-w-0">
          {shown.map((c) => <CollectionPane key={c.name} c={c} />)}
        </div>
      )}
    </>
  );
}

function CollectionPane({ c }: { c: Stat }) {
  const max = c.groups[0]?.count ?? 0;
  return (
    <Link href={`/admin/${encodeURIComponent(c.name)}`} className="glass-pane group flex flex-col gap-4 p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="display truncate text-[15px]">{c.label}</h2>
          <p className="mt-0.5 font-mono text-xs text-muted-foreground">{c.name}</p>
        </div>
        <span aria-hidden className="glass-chip flex size-9 shrink-0 items-center justify-center rounded-full transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5">
          <ArrowUpRight className="size-4" strokeWidth={1.5} />
        </span>
      </div>

      <div className="flex items-end gap-5">
        <div>
          <div className="text-4xl leading-none font-semibold tracking-tight tabular-nums">{c.count.toLocaleString()}</div>
          <div className="mt-1.5 text-xs text-muted-foreground">ჩანაწერი</div>
        </div>
        {c.last7 !== null && (
          <div>
            <div className={cn("text-lg leading-none font-semibold tabular-nums", c.last7 ? "text-lime" : "text-foreground/60")}>+{c.last7}</div>
            <div className="mt-1.5 text-xs text-muted-foreground">7 დღეში</div>
          </div>
        )}
        {c.sizeBytes !== null && (
          <div>
            <div className="text-lg leading-none font-semibold tabular-nums">{fmtBytes(c.sizeBytes)}</div>
            <div className="mt-1.5 text-xs text-muted-foreground">ზომა</div>
          </div>
        )}
      </div>

      {c.groups.length > 0 && (
        <ul aria-label={`${c.group} მიხედვით`} className="grid gap-1">
          {c.groups.slice(0, 4).map((g, i) => (
            <li key={g.value} className={cn("flex items-center gap-3 rounded-xl border border-transparent px-3 py-1.5 text-sm", i === 0 && "glass-lit")}>
              <span className="min-w-0 flex-1 truncate">{g.value}</span>
              <span aria-hidden className="h-1 w-16 overflow-hidden rounded-full bg-white/12">
                <span className="block h-full rounded-full bg-lime" style={{ width: `${max ? (g.count / max) * 100 : 0}%` }} />
              </span>
              <span className="w-8 text-right font-semibold tabular-nums">{g.count}</span>
            </li>
          ))}
          {c.groups.length > 4 && <li className="px-3 text-xs text-muted-foreground">+{c.groups.length - 4} სხვა</li>}
        </ul>
      )}

      {c.newest && <p className="mt-auto text-xs text-muted-foreground">ბოლო ჩანაწერი {fmtAgo(c.newest)}</p>}
    </Link>
  );
}
