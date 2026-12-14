"use client";
import { useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Plus, Search, Trees } from "lucide-react";
import { useApi } from "@/hooks/use-api";
import { useUser } from "@/components/user-provider";
import { Empty, ErrorBox, HealthBadge, LoadingList, PageHeader } from "@/components/common";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { HEALTH_LABELS, HEALTH_STATUSES } from "@/lib/constants";
import { qs } from "@/lib/fetcher";
import { fmtDate, isOverdue } from "@/lib/format";
import type { AreaDTO, PlantDTO, SpeciesDTO } from "@/lib/types";
import { cn } from "@/lib/utils";

export default function PlantsPage() {
  const sp = useSearchParams();
  const { canManage, user } = useUser();
  const [f, setF] = useState({ q: "", areaId: sp.get("areaId") ?? "", speciesId: "", health: sp.get("health") ?? "", due: false });
  const all = user?.role === "employee" ? 1 : undefined;
  const areas = useApi<{ areas: AreaDTO[] }>(`/api/areas${qs({ all })}`);
  const species = useApi<{ species: SpeciesDTO[] }>("/api/species");
  const { data, error, loading } = useApi<{ plants: PlantDTO[]; total: number }>(`/api/plants${qs({ ...f, due: f.due ? 1 : undefined, all })}`);

  return (
    <>
      <PageHeader
        title="მცენარეები"
        description={data ? `ნაპოვნია ${data.total}` : "ხეები და მცენარეები"}
        actions={canManage && <Button asChild><Link href={`/plants/new${f.areaId ? `?areaId=${f.areaId}` : ""}`}><Plus /> რეგისტრაცია</Link></Button>}
      />
      <div className="mb-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
        <div className="relative lg:col-span-1">
          <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input className="pl-9" placeholder="T-00001" value={f.q} onChange={(e) => setF({ ...f, q: e.target.value })} />
        </div>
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
        <label className="flex h-10 items-center gap-2 rounded-md border bg-card px-3 text-sm">
          <input type="checkbox" checked={f.due} onChange={(e) => setF({ ...f, due: e.target.checked })} className="accent-primary" />
          მოვლის ვადა გასულია
        </label>
      </div>
      {error && <ErrorBox message={error} />}
      {loading && !data ? <LoadingList /> : !data?.plants.length ? <Empty icon={Trees} title="მცენარეები ვერ მოიძებნა" /> : (
        <>
          {/* mobile cards */}
          <div className="space-y-2 md:hidden">
            {data.plants.map((p) => (
              <Link key={p._id} href={`/plants/${p._id}`} className="flex items-center justify-between gap-2 rounded-xl border bg-card p-3">
                <div className="min-w-0">
                  <p className="font-mono text-sm font-semibold">{p.tagId} <span className="font-sans font-normal">· {p.species?.name}</span></p>
                  <p className="truncate text-xs text-muted-foreground">{p.area?.name}</p>
                  <p className={cn("text-xs text-muted-foreground", isOverdue(p.nextMaintenanceAt) && "text-red-600")}>შემდეგი მოვლა: {fmtDate(p.nextMaintenanceAt)}</p>
                </div>
                <HealthBadge status={p.health} />
              </Link>
            ))}
          </div>
          {/* desktop table */}
          <div className="hidden rounded-xl border bg-card md:block">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>ID</TableHead><TableHead>სახეობა</TableHead><TableHead>ტერიტორია</TableHead><TableHead>დარგულია</TableHead>
                  <TableHead>მდგომარეობა</TableHead><TableHead>ბოლო მოვლა</TableHead><TableHead>შემდეგი მოვლა</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.plants.map((p) => (
                  <TableRow key={p._id}>
                    <TableCell><Link href={`/plants/${p._id}`} className="font-mono font-semibold text-primary hover:underline">{p.tagId}</Link></TableCell>
                    <TableCell>{p.species?.name}</TableCell>
                    <TableCell>{p.area?.name}</TableCell>
                    <TableCell>{fmtDate(p.plantedAt)}</TableCell>
                    <TableCell><HealthBadge status={p.health} /></TableCell>
                    <TableCell>{fmtDate(p.lastMaintenanceAt)}</TableCell>
                    <TableCell className={cn(isOverdue(p.nextMaintenanceAt) && "font-medium text-red-600")}>{fmtDate(p.nextMaintenanceAt)}</TableCell>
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
