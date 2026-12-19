"use client";
import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { cn } from "@/lib/utils";
import { List, Map as MapIcon, MapPin, Plus, Trees, ClipboardList } from "lucide-react";
import { useApi } from "@/hooks/use-api";
import { useUser } from "@/components/user-provider";
import { Empty, ErrorBox, LoadingList, PageHeader, SearchInput } from "@/components/common";
import { NativeSelect } from "@/components/ui/native-select";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { MapView } from "@/components/map";
import { AREA_TYPES, AREA_TYPE_LABELS, HEALTH_FILL, HEALTH_LABELS, HEALTH_STATUSES } from "@/lib/constants";
import { qs } from "@/lib/fetcher";
import type { AreaDTO } from "@/lib/types";
import { seedOf } from "@/components/plant-art";

export default function AreasPage() {
  const { isAdmin, user } = useUser();
  const [q, setQ] = useState("");
  const [type, setType] = useState("");
  // the list/map choice lives in the URL so reload and back keep it
  const sp = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const view: "list" | "map" = sp.get("view") === "map" ? "map" : "list";
  const setView = (v: "list" | "map") => router.replace(v === "map" ? `${pathname}?view=map` : pathname, { scroll: false });
  // employees browse every area (read-only)
  const { data, error, loading } = useApi<{ areas: AreaDTO[] }>(`/api/areas${qs({ q, type, all: user?.role === "employee" ? 1 : undefined })}`);
  // areas that need attention first: damaged or dried plants, then open tasks
  const need = (a: AreaDTO) => (a.health?.damaged ?? 0) + (a.health?.dried_out ?? 0) * 2 + (a.openTaskCount ?? 0);
  const areas = [...(data?.areas ?? [])].sort((a, b) => need(b) - need(a));

  return (
    <>
      <PageHeader photo="park"
        title="ტერიტორიები"
        description="პარკები, ქუჩები, ეზოები და სკვერები"
        actions={isAdmin && <Button asChild><Link href="/areas/new"><Plus /> დამატება</Link></Button>}
      />
      <div className="mb-4 flex flex-col gap-2 sm:flex-row">
        <SearchInput className="flex-1" aria-label="ძებნა" placeholder="ძებნა სახელით, მისამართით, კოდით" value={q} onChange={(e) => setQ(e.target.value)} />
        <div className="sm:w-48">
          <NativeSelect value={type} onChange={(e) => setType(e.target.value)}>
            <option value="">ყველა ტიპი</option>
            {AREA_TYPES.map((t) => <option key={t} value={t}>{AREA_TYPE_LABELS[t]}</option>)}
          </NativeSelect>
        </div>
        <div className="grid grid-cols-2 rounded-full bg-card p-1 shadow-xs sm:inline-grid" role="group" aria-label="ხედი">
          {([["list", List, "სია"], ["map", MapIcon, "რუკა"]] as const).map(([v, Icon, label]) => (
            <button key={v} type="button" aria-pressed={view === v} onClick={() => setView(v)} className={cn("flex h-10 items-center justify-center gap-1.5 rounded-full px-4 text-sm font-semibold transition-colors [&_svg]:size-4", view === v ? "bg-white text-forest" : "text-muted-foreground hover:text-foreground")}>
              <Icon /> {label}
            </button>
          ))}
        </div>
      </div>
      {error && <ErrorBox message={error} />}
      {loading && !data ? (
        <LoadingList />
      ) : !areas.length ? (
        <Empty icon={MapPin} title="ტერიტორიები ვერ მოიძებნა">
          {isAdmin ? "დაამატეთ პირველი ტერიტორია." : user?.role === "manager" ? "ადმინისტრატორს ჯერ არ მოუნიჭებია თქვენთვის ტერიტორია." : null}
        </Empty>
      ) : view === "map" ? (
        <MapView
          height={520}
          // marker size grows with open tasks
          markers={areas.filter((a) => a.location).map((a) => ({ id: a._id, ...a.location!, label: `${a.name} · ${a.openTaskCount ?? 0} ღია დავალება`, href: `/areas/${a._id}`, radius: 7 + Math.min(a.openTaskCount ?? 0, 12) / 1.5 }))}
        />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 [&>*]:min-w-0">
          {areas.map((a) => (
            <Link key={a._id} href={`/areas/${a._id}`} className="group relative overflow-hidden surface p-4 pr-16 transition-transform active:scale-[0.99]">
              {/* a narrow peek of real greenery fading into the card, so the name keeps the width */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={["/photos/park.jpg", "/photos/leaves-dark.jpg", "/photos/leaves-ivy.jpg", "/photos/sprout.jpg"][seedOf(a._id) % 4]} alt="" loading="lazy" className="absolute inset-y-0 right-0 h-full w-16 object-cover opacity-70 [mask-image:linear-gradient(to_right,transparent,black_80%)]" />
              <Badge variant="secondary">{AREA_TYPE_LABELS[a.type]}</Badge>
              <p className="mt-2 line-clamp-2 text-lg leading-tight font-extrabold">{a.name}</p>
              <p className="truncate text-[13px] text-muted-foreground">{a.address || "მისამართი არ არის"}</p>
              {/* the area's plant health mix, same colours as the home reading */}
              {!!a.plantCount && (
                <div className="mt-3 flex h-1.5 gap-0.5 overflow-hidden rounded-full" role="img" aria-label={HEALTH_STATUSES.map((h) => `${HEALTH_LABELS[h]}: ${a.health?.[h] ?? 0}`).join(", ")}>
                  {HEALTH_STATUSES.filter((h) => a.health?.[h]).map((h) => <span key={h} className={cn("rounded-full", HEALTH_FILL[h])} style={{ width: `${((a.health?.[h] ?? 0) / a.plantCount!) * 100}%` }} />)}
                </div>
              )}
              <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
                <span className="inline-flex items-center gap-1 font-semibold text-foreground"><Trees className="size-4" /> {a.plantCount} მცენარე</span>
                <span className="inline-flex items-center gap-1"><ClipboardList className="size-4" /> {a.openTaskCount} ღია დავალება</span>
                {!!((a.health?.damaged ?? 0) + (a.health?.dried_out ?? 0)) && <span className="font-medium text-amber-100">{(a.health?.damaged ?? 0) + (a.health?.dried_out ?? 0)} საყურადღებო</span>}
              </div>
            </Link>
          ))}
        </div>
      )}
    </>
  );
}
