"use client";
import { useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Plus, Trees } from "lucide-react";
import { useApi } from "@/hooks/use-api";
import { useUser } from "@/components/user-provider";
import { Empty, ErrorBox, FilterBar, HealthBadge, LoadingList, PageHeader, SearchInput } from "@/components/common";
import { NativeSelect } from "@/components/ui/native-select";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { HEALTH_LABELS, HEALTH_STATUSES } from "@/lib/constants";
import { qs } from "@/lib/fetcher";
import { fmtDate, isLongOverdue, isOverdue } from "@/lib/format";
import type { AreaDTO, PlantDTO, SpeciesDTO } from "@/lib/types";
import { cn } from "@/lib/utils";
import { PlantThumb, seedOf } from "@/components/plant-art";

export default function PlantsPage() {
  const sp = useSearchParams();
  const { canManage, user } = useUser();
  const [f, setF] = useState({ q: "", areaId: sp.get("areaId") ?? "", speciesId: "", health: sp.get("health") ?? "", due: false });
  const all = user?.role === "employee" ? 1 : undefined;
  const areas = useApi<{ areas: AreaDTO[] }>(`/api/areas${qs({ all })}`);
  const species = useApi<{ species: SpeciesDTO[] }>("/api/species");
  const { data, error, loading } = useApi<{ plants: PlantDTO[]; total: number }>(`/api/plants${qs({ ...f, due: f.due ? 1 : undefined, all })}`);
  // soonest care first, so the plants that need work lead the list; one count instead of red on every row
  const plants = data ? [...data.plants].sort((a, b) => (a.nextMaintenanceAt ? +new Date(a.nextMaintenanceAt) : Infinity) - (b.nextMaintenanceAt ? +new Date(b.nextMaintenanceAt) : Infinity)) : [];
  const late = plants.filter((p) => isOverdue(p.nextMaintenanceAt)).length;
  const active = [f.areaId, f.speciesId, f.health, f.due].filter(Boolean).length;

  return (
    <>
      <PageHeader photo="ivy"
        title="მცენარეები"
        description={data ? `ნაპოვნია ${data.total}${late ? ` · მოვლის ვადა გასულია: ${late}` : ""}` : "ხეები და მცენარეები"}
        actions={canManage && <Button asChild><Link href={`/plants/new${f.areaId ? `?areaId=${f.areaId}` : ""}`}><Plus /> რეგისტრაცია</Link></Button>}
      />
      <FilterBar className="md:grid-cols-3 xl:grid-cols-5" active={active} search={<SearchInput aria-label="ძებნა ID-ით" placeholder="T-00001" value={f.q} onChange={(e) => setF({ ...f, q: e.target.value })} />}>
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
      {error && <ErrorBox message={error} />}
      {loading && !data ? <LoadingList /> : !plants.length ? <Empty icon={Trees} title="მცენარეები ვერ მოიძებნა" /> : (
        <>
          {/* mobile cards */}
          <div className="space-y-3 md:hidden">
            {plants.map((p) => (
              <Link key={p._id} href={`/plants/${p._id}`} className="flex min-w-0 items-center gap-3 surface p-3">
                <PlantThumb kind={p.species?.kind} seed={seedOf(p._id)} health={p.health} />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-bold">{p.species?.name ?? "—"}</p>
                  <p className="truncate text-[13px] text-muted-foreground"><span className="font-semibold text-foreground">{HEALTH_LABELS[p.health]}</span> · <span className="font-mono">{p.tagId}</span> · {p.area?.name}</p>
                  <p className={cn("text-[13px] text-muted-foreground", isLongOverdue(p.nextMaintenanceAt) && "font-semibold text-red-300")}>შემდეგი მოვლა: {fmtDate(p.nextMaintenanceAt)}</p>
                </div>
              </Link>
            ))}
          </div>
          {/* desktop table */}
          <div className="hidden overflow-hidden surface md:block">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>ID</TableHead><TableHead>სახეობა</TableHead><TableHead>ტერიტორია</TableHead><TableHead className="max-xl:hidden">დარგულია</TableHead>
                  <TableHead>მდგომარეობა</TableHead><TableHead className="max-lg:hidden">ბოლო მოვლა</TableHead><TableHead>შემდეგი მოვლა</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {plants.map((p) => (
                  <TableRow key={p._id}>
                    <TableCell className="whitespace-nowrap"><Link href={`/plants/${p._id}`} className="font-mono font-semibold text-primary hover:underline">{p.tagId}</Link></TableCell>
                    <TableCell>{p.species?.name}</TableCell>
                    <TableCell>{p.area?.name}</TableCell>
                    <TableCell className="max-xl:hidden">{fmtDate(p.plantedAt)}</TableCell>
                    <TableCell><HealthBadge status={p.health} /></TableCell>
                    <TableCell className="max-lg:hidden">{fmtDate(p.lastMaintenanceAt)}</TableCell>
                    <TableCell className={cn("whitespace-nowrap", isLongOverdue(p.nextMaintenanceAt) && "font-medium text-red-300")}>{fmtDate(p.nextMaintenanceAt)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </>
      )}
    </>
  );
}
