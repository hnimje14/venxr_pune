"use client";

import { useEffect, useRef } from "react";
import "leaflet/dist/leaflet.css";
import type { LatLng as Corner } from "@/lib/geo";
import { parseCoordinatePair, parseRectangle } from "@/lib/geo";

type Leaflet = typeof import("leaflet");

const SATELLITE = "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}";
const LABELS = "https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}";

const toPair = (text: string): Corner | null => {
  const p = parseCoordinatePair(text);
  return p ? [p.lat, p.lng] : null;
};

/**
 * Satellite map for drawing an office rectangle: tap the four corners of the building
 * (each tap fills the next empty corner), drag a numbered pin to fine-tune it.
 * The four text fields stay the source of truth; this map only reads and writes them.
 */
export function CornerPickerMap({
  corners,
  onChange,
  center,
}: {
  corners: string[];
  onChange: (next: string[]) => void;
  center: { lat: number; lng: number };
}) {
  const el = useRef<HTMLDivElement>(null);
  const L = useRef<Leaflet | null>(null);
  const map = useRef<import("leaflet").Map | null>(null);
  const layer = useRef<import("leaflet").LayerGroup | null>(null);
  const latest = useRef({ corners, onChange });
  latest.current = { corners, onChange };

  // Create the map once.
  useEffect(() => {
    let cancelled = false;
    void import("leaflet").then((leaflet) => {
      if (cancelled || !el.current || map.current) return;
      L.current = leaflet;
      const filled = corners.map(toPair).filter((c): c is Corner => c !== null);
      const m = leaflet.map(el.current, { zoomControl: true, attributionControl: true, maxZoom: 21 });
      leaflet
        .tileLayer(SATELLITE, { maxZoom: 21, maxNativeZoom: 19, attribution: "Imagery © Esri, Maxar, Earthstar Geographics" })
        .addTo(m);
      leaflet.tileLayer(LABELS, { maxZoom: 21, maxNativeZoom: 19 }).addTo(m);
      if (filled.length >= 2) m.fitBounds(leaflet.latLngBounds(filled), { padding: [40, 40], maxZoom: 20 });
      else m.setView(filled[0] ?? [center.lat, center.lng], 19);

      m.on("click", (e: import("leaflet").LeafletMouseEvent) => {
        const { corners: current, onChange: change } = latest.current;
        const i = current.findIndex((c) => !c.trim());
        if (i === -1) return; // all four set: drag a pin, or clear to start again
        change(current.map((c, j) => (j === i ? `${e.latlng.lat.toFixed(7)}, ${e.latlng.lng.toFixed(7)}` : c)));
      });
      map.current = m;
      layer.current = leaflet.layerGroup().addTo(m);
      draw();
    });
    return () => {
      cancelled = true;
      map.current?.remove();
      map.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- created once; later changes are drawn below
  }, []);

  // Redraw pins and the outline whenever the corners change.
  useEffect(() => {
    // draw reads the latest corners from the ref.
    draw();
  }, [corners]);

  function draw() {
    const leaflet = L.current;
    const group = layer.current;
    if (!leaflet || !group) return;
    group.clearLayers();
    const { corners: current } = latest.current;

    current.forEach((text, i) => {
      const pair = toPair(text);
      if (!pair) return;
      const pin = leaflet.marker(pair, {
        draggable: true,
        icon: leaflet.divIcon({
          className: "",
          html: `<span style="display:flex;width:26px;height:26px;align-items:center;justify-content:center;border-radius:9999px;background:#1f2a5c;color:#fff;font:700 12px system-ui;border:2px solid #fff;box-shadow:0 1px 4px rgba(0,0,0,.5)">${i + 1}</span>`,
          iconSize: [26, 26],
          iconAnchor: [13, 13],
        }),
      });
      pin.on("dragend", () => {
        const p = pin.getLatLng();
        const { corners: now, onChange: change } = latest.current;
        change(now.map((c, j) => (j === i ? `${p.lat.toFixed(7)}, ${p.lng.toFixed(7)}` : c)));
      });
      pin.addTo(group);
    });

    const rect = parseRectangle(current).corners;
    const filled = current.map(toPair).filter((c): c is Corner => c !== null);
    if (rect) {
      leaflet.polygon(rect, { color: "#2ecc9a", weight: 3, fillOpacity: 0.15 }).addTo(group);
    } else if (filled.length >= 2) {
      leaflet.polyline(filled, { color: "#ff7a6b", weight: 2, dashArray: "6 6" }).addTo(group);
    }
  }

  const next = corners.findIndex((c) => !c.trim());
  return (
    <div className="space-y-1.5">
      <div ref={el} className="h-72 w-full overflow-hidden rounded-xl ring-1 ring-lavender sm:h-80" style={{ zIndex: 0 }} />
      <p className="text-[11px] text-graphite/65">
        {next === -1
          ? "All four corners set. Drag a numbered pin to fine-tune it, or clear the corners to start again."
          : `Zoom in on the building and tap its corner ${next + 1}. Drag a pin to fine-tune it.`}
      </p>
    </div>
  );
}
