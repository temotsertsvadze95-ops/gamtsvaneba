"use client";
import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { cn } from "@/lib/utils";
import { List, Map as MapIcon, MapPin, Plus, ClipboardList } from "lucide-react";
import { useApi } from "@/hooks/use-api";
import { useUser } from "@/components/user-provider";
import { Empty, ErrorBox, LoadingList, PageHeader, SearchInput } from "@/components/common";
import { NativeSelect } from "@/components/ui/native-select";
import { Button } from "@/components/ui/button";
import { MapView } from "@/components/map";
import { AREA_TYPES, AREA_TYPE_LABELS, HEALTH_FILL, HEALTH_LABELS, HEALTH_STATUSES } from "@/lib/constants";
import { qs } from "@/lib/fetcher";
import type { AreaDTO } from "@/lib/types";
import { photoUrl } from "@/components/photos";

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
        <>
        {/* one key for the health colours used in every card's bar */}
        <ul className="mb-5 flex flex-wrap gap-x-4 gap-y-1 text-xs text-white/65" aria-hidden>
          {HEALTH_STATUSES.map((h) => <li key={h} className="inline-flex items-center gap-1.5"><span className={cn("size-2 rounded-full", HEALTH_FILL[h])} />{HEALTH_LABELS[h]}</li>)}
        </ul>
        <div className="grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3 [&>*]:min-w-0">
          {areas.map((a, i) => {
            const attention = (a.health?.damaged ?? 0) + (a.health?.dried_out ?? 0);
            const mix = HEALTH_STATUSES.map((h) => `${HEALTH_LABELS[h]}: ${a.health?.[h] ?? 0}`).join(", ");
            return (
            <Link key={a._id} href={`/areas/${a._id}`} className="group flex flex-col text-white outline-offset-4 focus-visible:outline-2 focus-visible:outline-white">
              {/* the area's newest field photo in a thin white frame; stock leaves (never the same twice in a row) until work there is photographed */}
              <div className="aspect-[16/10] overflow-hidden rounded-[1.5rem] border-2 border-white/80 bg-black transition-colors group-hover:border-white">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={a.coverPhotoId ? photoUrl(a.coverPhotoId) : ["/photos/leaves-dark.jpg", "/photos/monstera-dark.jpg", "/photos/leaves-ivy.jpg"][i % 3]} alt="" loading="lazy" className="size-full object-cover brightness-[0.85] saturate-[0.9] transition-transform duration-700 ease-out group-hover:scale-[1.05]" />
              </div>
              <div className="mt-3 flex items-end gap-3">
                <span className="text-3xl leading-none font-black tabular-nums">{a.plantCount ?? 0}</span>
                <span className="pb-0.5 text-sm text-white/70">მცენარე</span>
                <span className="mb-1.5 h-px flex-1 bg-white/40" />
                <span className="pb-0.5 text-sm text-white/70">{AREA_TYPE_LABELS[a.type]}</span>
              </div>
              {/* two lines kept for the name, so bars and counts line up across a row */}
              <p className="mt-3 line-clamp-2 min-h-[2.5em] text-xl leading-tight font-semibold">{a.name}</p>
              <p className="truncate text-[13px] text-white/60">{a.address || "მისამართი არ არის"}</p>
              {!!a.plantCount && (
                <div className="mt-3 flex h-1 gap-0.5 overflow-hidden rounded-full" role="img" aria-label={mix} title={mix}>
                  {HEALTH_STATUSES.filter((h) => a.health?.[h]).map((h) => <span key={h} className={cn("rounded-full", HEALTH_FILL[h])} style={{ width: `${((a.health?.[h] ?? 0) / a.plantCount!) * 100}%` }} />)}
                </div>
              )}
              <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-white/70">
                {!!attention && <span className="inline-flex items-center gap-1.5 font-semibold text-orange-300"><span className="size-2 rounded-full bg-orange-500" />{attention} საყურადღებო</span>}
                <span className="inline-flex items-center gap-1"><ClipboardList className="size-4" /> {a.openTaskCount} ღია დავალება</span>
              </div>
            </Link>
            );
          })}
        </div>
        </>
      )}
    </>
  );
}
