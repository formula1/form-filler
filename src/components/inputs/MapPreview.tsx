import { useEffect, useRef } from "react";
import * as L from "leaflet";
import "leaflet/dist/leaflet.css";

/**
 * Small OpenStreetMap view centered on the geocoded address. Purely
 * visual confirmation — the structured fields remain the answer.
 * Uses a circle marker so no icon image assets are needed.
 */
export function MapPreview({ lat, lon }: { lat: number, lon: number }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.CircleMarker | null>(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;
    const map = L.map(containerRef.current, {
      zoomControl: false,
      attributionControl: true,
    }).setView([lat, lon], 16);
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      maxZoom: 19,
    }).addTo(map);
    markerRef.current = L.circleMarker([lat, lon], {
      radius: 9,
      color: "#1e40af",
      fillColor: "#2563eb",
      fillOpacity: 0.6,
    }).addTo(map);
    mapRef.current = map;
    return () => {
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
    };
    // Initial mount only; position updates are handled below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    mapRef.current?.setView([lat, lon], mapRef.current.getZoom());
    markerRef.current?.setLatLng([lat, lon]);
  }, [lat, lon]);

  return <div ref={containerRef} className="map-preview" />;
}
