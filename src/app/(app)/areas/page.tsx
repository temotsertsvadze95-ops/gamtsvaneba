"use client";
import { useState } from "react";
import Link from "next/link";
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
      <PageHeader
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
        <div className="inline-flex rounded-md border p-0.5">
          <Button size="sm" variant={view === "list" ? "secondary" : "ghost"} onClick={() => setView("list")}><List /> სია</Button>
          <Button size="sm" variant={view === "map" ? "secondary" : "ghost"} onClick={() => setView("map")}><MapIcon /> რუკა</Button>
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
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {areas.map((a) => (
            <Link key={a._id} href={`/areas/${a._id}`} className="rounded-xl border bg-card p-4 shadow-xs transition-colors hover:bg-accent/40">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate font-medium">{a.name}</p>
                  <p className="truncate text-xs text-muted-foreground">{a.address || "მისამართი არ არის"}</p>
                </div>
                <Badge variant="secondary">{AREA_TYPE_LABELS[a.type]}</Badge>
              </div>
              <div className="mt-3 flex items-center gap-4 text-sm text-muted-foreground">
                <span className="inline-flex items-center gap-1"><Trees className="size-4" /> {a.plantCount}</span>
                <span className="inline-flex items-center gap-1"><ClipboardList className="size-4" /> {a.openTaskCount} ღია</span>
                <span className="ml-auto font-mono text-xs">{a.code}</span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </>
  );
}
