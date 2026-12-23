"use client";
import { useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Plus, Trees } from "lucide-react";
import { useApi } from "@/hooks/use-api";
import { useUser } from "@/components/user-provider";
import { Empty, ErrorBox, FilterBar, PageHeader, SearchInput } from "@/components/common";
import { NativeSelect } from "@/components/ui/native-select";
import { Button } from "@/components/ui/button";
import { HEALTH_LABELS, HEALTH_STATUSES } from "@/lib/constants";
import { qs } from "@/lib/fetcher";
import { isLongOverdue } from "@/lib/format";
import { differenceInCalendarDays } from "date-fns";
import type { AreaDTO, PlantDTO, SpeciesDTO } from "@/lib/types";
import { PlantRow } from "@/components/plant-card";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

/** Sections by next care, most urgent first; a section only shows when it has plants */
const GROUPS = [
  { key: "long", title: "7+ დღით გვიან", test: (n: number | null) => n !== null && n < -7 },
  { key: "late", title: "ვადაგასული", test: (n: number | null) => n !== null && n < 0 },
  { key: "week", title: "ამ კვირაში", test: (n: number | null) => n !== null && n <= 7 },
  { key: "later", title: "მოგვიანებით", test: (n: number | null) => n !== null },
  { key: "none", title: "გრაფიკის გარეშე", test: () => true },
];
const daysTo = (d?: string | null) => (d ? differenceInCalendarDays(new Date(d), new Date()) : null);
export default function PlantsPage() {
  const sp = useSearchParams();
  const { canManage, user } = useUser();
  const [f, setF] = useState({ q: "", areaId: sp.get("areaId") ?? "", speciesId: "", health: sp.get("health") ?? "", due: false });
  const [longLate, setLongLate] = useState(false);
  const all = user?.role === "employee" ? 1 : undefined;
  const areas = useApi<{ areas: AreaDTO[] }>(`/api/areas${qs({ all })}`);
  const species = useApi<{ species: SpeciesDTO[] }>("/api/species");
  const { data, error, loading } = useApi<{ plants: PlantDTO[]; total: number }>(`/api/plants${qs({ ...f, due: f.due ? 1 : undefined, all })}`);
  // soonest care first, so the plants that need work lead the list; an exact tag ID match goes first of all
  const due = (p: PlantDTO) => (p.nextMaintenanceAt ? +new Date(p.nextMaintenanceAt) : Infinity);
  const exact = (p: PlantDTO) => (f.q && p.tagId.toLowerCase() === f.q.trim().toLowerCase() ? 0 : 1);
  const sorted = data ? [...data.plants].sort((a, b) => exact(a) - exact(b) || due(a) - due(b)) : [];
  const late = sorted.filter((p) => isLongOverdue(p.nextMaintenanceAt)).length;
  const plants = longLate ? sorted.filter((p) => isLongOverdue(p.nextMaintenanceAt)) : sorted;
  // an exact ID hit stays on top on its own; otherwise plants fall into care sections
  const hit = plants.length > 0 && exact(plants[0]) === 0;
  const groups = hit ? [{ key: "hit", title: "ნაპოვნი", items: plants }]
    : GROUPS.map((g) => ({ key: g.key, title: g.title, items: plants.filter((p) => GROUPS.find((x) => x.test(daysTo(p.nextMaintenanceAt))) === g) })).filter((g) => g.items.length);
  const hideArea = !!f.areaId;
  const active = [f.areaId, f.speciesId, f.health, f.due].filter(Boolean).length;

  return (
    <>
      <PageHeader photo="ivy"
        title="მცენარეები"
        description="ხეები და მცენარეები"
        actions={canManage && <Button asChild><Link href={`/plants/new${f.areaId ? `?areaId=${f.areaId}` : ""}`}><Plus /> რეგისტრაცია</Link></Button>}
      />
      <FilterBar className="md:grid-cols-3 xl:grid-cols-5" active={active} search={<SearchInput aria-label="ძებნა ID-ით" placeholder="ძებნა ID-ით (T-00001)" value={f.q} onChange={(e) => setF({ ...f, q: e.target.value })} />}>
        <NativeSelect value={f.areaId} onChange={(e) => setF({ ...f, areaId: e.target.value })}>
          <option value="">ყველა ტერიტორია</option>
          {areas.data?.areas.map((a) => <option key={a._id} value={a._id}>{a.name}</option>)}
        </NativeSelect>
        <NativeSelect value={f.speciesId} onChange={(e) => setF({ ...f, speciesId: e.target.value })}>
          <option value="">ყველა სახეობა</option>
          {species.data?.species.map((s) => <option key={s._id} value={s._id}>{s.name}</option>)}
        </NativeSelect>
        <NativeSelect value={f.health} onChange={(e) => setF({ ...f, health: e.target.value })}>
          <option value="">ყველა მდგომარეობა</option>
          {HEALTH_STATUSES.map((h) => <option key={h} value={h}>{HEALTH_LABELS[h]}</option>)}
        </NativeSelect>
        <label className="flex h-11 items-center gap-2 rounded-xl border bg-card px-3 text-sm md:h-10">
          <input type="checkbox" checked={f.due} onChange={(e) => setF({ ...f, due: e.target.checked })} className="accent-primary" />
          მოვლის ვადა გასულია
        </label>
      </FilterBar>
      {/* result count and the late filter share one row */}
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <p className="text-sm text-muted-foreground tabular-nums">{data ? `${plants.length} მცენარე` : " "}</p>
        {late > 0 && (
          <button type="button" aria-pressed={longLate} onClick={() => setLongLate(!longLate)}
            className={cn("flex h-11 items-center gap-1.5 rounded-full border px-3 text-sm tabular-nums md:h-9",
              longLate ? "border-overdue/60 bg-overdue/15 font-semibold text-overdue" : "border-hairline text-overdue hover:bg-white/5")}>
            7+ დღით გვიან: {late}
          </button>
        )}
      </div>
      {error && <ErrorBox message={error} />}
      {loading && !data ? (
        // placeholders in the same shape as what loads, so nothing jumps
        <div className="space-y-3">
          {Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-20 w-full rounded-3xl" />)}
        </div>
      ) : !plants.length ? <Empty icon={Trees} title="მცენარეები ვერ მოიძებნა" /> : (
        <div className="space-y-6">
          {groups.map((g) => (
            // off-screen sections skip layout and paint until scrolled near
            <section key={g.key} aria-labelledby={`g-${g.key}`} className="[contain-intrinsic-size:auto_900px] [content-visibility:auto]">
              <h2 id={`g-${g.key}`} className={cn("mb-1 text-sm font-semibold", g.key === "long" ? "text-overdue" : "text-muted-foreground")}>
                {g.title} <span className="font-normal tabular-nums">· {g.items.length}</span>
              </h2>
              <div className="space-y-3 pt-2">{g.items.map((p) => <PlantRow key={p._id} plant={p} hideArea={hideArea} />)}</div>
            </section>
          ))}
        </div>
      )}
    </>
  );
}
