"use client";
import { useState } from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { List, Map as MapIcon, MapPin, Plus, Search, Trees, ClipboardList } from "lucide-react";
import { useApi } from "@/hooks/use-api";
import { useUser } from "@/components/user-provider";
import { Empty, ErrorBox, LoadingList, PageHeader } from "@/components/common";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { MapView } from "@/components/map";
import { AREA_TYPES, AREA_TYPE_LABELS } from "@/lib/constants";
import { qs } from "@/lib/fetcher";
import type { AreaDTO } from "@/lib/types";
import { seedOf } from "@/components/plant-art";

export default function AreasPage() {
  const { isAdmin, user } = useUser();
  const [q, setQ] = useState("");
  const [type, setType] = useState("");
  const [view, setView] = useState<"list" | "map">("list");
  // employees browse every area (read-only)
  const { data, error, loading } = useApi<{ areas: AreaDTO[] }>(`/api/areas${qs({ q, type, all: user?.role === "employee" ? 1 : undefined })}`);
  const areas = data?.areas ?? [];

  return (
    <>
      <PageHeader photo="park"
        title="ტერიტორიები"
        description="პარკები, ქუჩები, ეზოები და სკვერები"
        actions={isAdmin && <Button asChild><Link href="/areas/new"><Plus /> დამატება</Link></Button>}
      />
      <div className="mb-4 flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1">
          <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input className="pl-9" placeholder="ძებნა სახელით, მისამართით, კოდით" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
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
          markers={areas.filter((a) => a.location).map((a) => ({ id: a._id, ...a.location!, label: a.name, href: `/areas/${a._id}` }))}
        />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 [&>*]:min-w-0">
          {areas.map((a) => (
            <Link key={a._id} href={`/areas/${a._id}`} className="group relative overflow-hidden surface p-4 pr-24 transition-transform active:scale-[0.99]">
              {/* a strip of real greenery fading into the card */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={["/photos/park.jpg", "/photos/leaves-dark.jpg", "/photos/leaves-ivy.jpg", "/photos/sprout.jpg"][seedOf(a._id) % 4]} alt="" loading="lazy" className="absolute inset-y-0 right-0 h-full w-24 object-cover opacity-80 [mask-image:linear-gradient(to_right,transparent,black_70%)]" />
              <Badge variant="secondary">{AREA_TYPE_LABELS[a.type]}</Badge>
              <p className="mt-2 truncate text-lg leading-tight font-extrabold">{a.name}</p>
              <p className="truncate text-[13px] text-muted-foreground">{a.address || "მისამართი არ არის"}</p>
              <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
                <span className="inline-flex items-center gap-1 font-semibold text-foreground"><Trees className="size-4" /> {a.plantCount}</span>
                <span className="inline-flex items-center gap-1"><ClipboardList className="size-4" /> {a.openTaskCount} ღია</span>
                <span className="font-mono text-[13px]">{a.code}</span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </>
  );
}
