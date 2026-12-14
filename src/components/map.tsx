"use client";
import dynamic from "next/dynamic";
import { useState } from "react";
import { Crosshair, X } from "lucide-react";
import { toast } from "sonner";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import type { GeoPoint } from "@/lib/types";
import type { MapMarker } from "./map-inner";

// Leaflet touches `window`, so it is loaded client-side only
const MapInner = dynamic(() => import("./map-inner"), { ssr: false, loading: () => <Skeleton className="h-[300px] w-full" /> });

export type { MapMarker };

export function MapView({ markers, height = 300 }: { markers: MapMarker[]; height?: number }) {
  return <MapInner markers={markers} height={height} />;
}

export function LocationPicker({ value, onChange, height = 260, context = [] }: {
  value: GeoPoint | null | undefined; onChange: (p: GeoPoint | null) => void; height?: number; context?: MapMarker[];
}) {
  const [locating, setLocating] = useState(false);
  function useMyLocation() {
    if (!navigator.geolocation) return toast.error("გეოლოკაცია მიუწვდომელია");
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        onChange({ lat: +pos.coords.latitude.toFixed(6), lng: +pos.coords.longitude.toFixed(6) });
        setLocating(false);
      },
      () => {
        toast.error("მდებარეობის მიღება ვერ მოხერხდა");
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 15000 }
    );
  }
  return (
    <div className="space-y-2">
      <MapInner markers={context} picked={value ?? null} onPick={onChange} height={height} />
      <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
        <Button type="button" size="sm" variant="outline" onClick={useMyLocation} disabled={locating}>
          <Crosshair /> ჩემი მდებარეობა
        </Button>
        {value ? (
          <>
            <span>{value.lat}, {value.lng}</span>
            <Button type="button" size="sm" variant="ghost" onClick={() => onChange(null)}>
              <X /> წაშლა
            </Button>
          </>
        ) : (
          <span>დააწკაპუნეთ რუკაზე წერტილის მოსანიშნად</span>
        )}
      </div>
    </div>
  );
}
