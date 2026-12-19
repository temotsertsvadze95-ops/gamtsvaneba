"use client";
import { useEffect } from "react";
import { MapContainer, TileLayer, CircleMarker, Popup, useMap, useMapEvents } from "react-leaflet";
import L from "leaflet";
import { DEFAULT_CENTER } from "@/lib/constants";
import type { GeoPoint } from "@/lib/types";

export type MapMarker = GeoPoint & { id: string; label?: string; href?: string; color?: string; radius?: number };

function FitBounds({ points }: { points: GeoPoint[] }) {
  const map = useMap();
  useEffect(() => {
    if (points.length === 1) map.setView([points[0].lat, points[0].lng], 16);
    else if (points.length > 1) map.fitBounds(L.latLngBounds(points.map((p) => [p.lat, p.lng])), { padding: [30, 30], maxZoom: 17 });
  }, [map, points]);
  return null;
}

function ClickHandler({ onPick }: { onPick: (p: GeoPoint) => void }) {
  useMapEvents({ click: (e) => onPick({ lat: +e.latlng.lat.toFixed(6), lng: +e.latlng.lng.toFixed(6) }) });
  return null;
}

export default function MapInner({
  markers = [], height = 300, onPick, picked,
}: { markers?: MapMarker[]; height?: number; onPick?: (p: GeoPoint) => void; picked?: GeoPoint | null }) {
  const pts = picked ? [picked] : markers;
  return (
    <div style={{ height }} className="overflow-hidden rounded-3xl">
      <MapContainer center={DEFAULT_CENTER} zoom={12} scrollWheelZoom className="size-full">
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <FitBounds points={pts} />
        {onPick && <ClickHandler onPick={onPick} />}
        {markers.map((m) => (
          <CircleMarker
            key={m.id}
            center={[m.lat, m.lng]}
            radius={m.radius ?? 8}
            pathOptions={{ color: "#0d1a10", weight: 2, fillColor: m.color ?? "#c8e64a", fillOpacity: 0.95 }}
          >
            {m.label && (
              <Popup>
                {m.href ? <a href={m.href}>{m.label}</a> : m.label}
              </Popup>
            )}
          </CircleMarker>
        ))}
        {picked && (
          <CircleMarker center={[picked.lat, picked.lng]} radius={10} pathOptions={{ color: "#fff", weight: 3, fillColor: "#dc2626", fillOpacity: 1 }} />
        )}
      </MapContainer>
    </div>
  );
}
