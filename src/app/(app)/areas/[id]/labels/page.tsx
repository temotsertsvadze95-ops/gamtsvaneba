"use client";
import { useParams } from "next/navigation";
import { Printer } from "lucide-react";
import { useApi } from "@/hooks/use-api";
import { ErrorBox, LoadingList, PageHeader } from "@/components/common";
import { Button } from "@/components/ui/button";
import { QrImage } from "@/components/qr";
import type { AreaDTO, PlantDTO } from "@/lib/types";
import { HEALTH_STATUSES, HEALTH_LABELS } from "@/lib/constants";
import { useState } from "react";

/** Printable A4 sheet of QR tags for every plant in an area */
export default function LabelsPage() {
  const { id } = useParams<{ id: string }>();
  const area = useApi<{ area: AreaDTO }>(`/api/areas/${id}`);
  const [health, setHealth] = useState("");
  const plants = useApi<{ plants: PlantDTO[] }>(`/api/plants?areaId=${id}&limit=1000${health ? `&health=${health}` : ""}`);

  return (
    <>
      <div className="no-print">
        <PageHeader
          title="QR ეტიკეტები"
          description={area.data ? `${area.data.area.name} — ${plants.data?.plants.length ?? 0} ეტიკეტი` : ""}
          back={`/areas/${id}`}
          actions={<Button onClick={() => window.print()} disabled={!plants.data?.plants.length}><Printer /> ბეჭდვა</Button>}
        />
        <div className="mb-4 flex flex-wrap gap-2 text-sm">
          <button onClick={() => setHealth("")} className={`rounded-full border px-3 py-1 ${!health ? "bg-primary text-primary-foreground" : ""}`}>ყველა</button>
          {HEALTH_STATUSES.map((h) => (
            <button key={h} onClick={() => setHealth(h)} className={`rounded-full border px-3 py-1 ${health === h ? "bg-primary text-primary-foreground" : ""}`}>
              {HEALTH_LABELS[h]}
            </button>
          ))}
        </div>
      </div>
      {plants.error && <ErrorBox message={plants.error} />}
      {!plants.data ? (
        <LoadingList />
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 print:grid-cols-4 print:gap-2">
          {plants.data.plants.map((p) => (
            <div key={p._id} className="flex break-inside-avoid flex-col items-center rounded-lg border border-dashed bg-white p-3 text-center print:p-2">
              <QrImage tagId={p.tagId} size={120} />
              <div className="mt-1 font-mono text-base font-bold tracking-wider">{p.tagId}</div>
              <div className="truncate text-xs text-neutral-600">{p.species?.name}</div>
              <div className="truncate text-[10px] text-neutral-500">{area.data?.area.name}</div>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
