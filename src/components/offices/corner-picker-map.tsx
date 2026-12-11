"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { LocateFixed } from "lucide-react";
import "leaflet/dist/leaflet.css";
import type { LatLng as Corner } from "@/lib/geo";
import { parseCoordinatePair, parseRectangle } from "@/lib/geo";

type Leaflet = typeof import("leaflet");

const SATELLITE = "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}";
const STREETS = "https://tile.openstreetmap.org/{z}/{x}/{y}.png";
const LABELS = "https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}";

const toPair = (text: string): Corner | null => {
  const p = parseCoordinatePair(text);
  return p ? [p.lat, p.lng] : null;
};

/**
 * Satellite map for drawing an office rectangle: tap the four corners of the building
 * (each tap fills the next empty corner), drag a numbered pin to fine-tune it.
 * The four text fields stay the source of truth; this map only reads and writes them.
 * `readOnly` shows the rectangle without editing. "Recenter" zooms back to the building.
 * The Map tab is a normal street map with a pin on the office; Satellite is for the corners.
 * `actions` (e.g. an Edit button) sit on the map's bottom-left corner.
 */
export function CornerPickerMap({
  corners,
  onChange,
  center,
  readOnly = false,
  actions,
}: {
  corners: string[];
  onChange?: (next: string[]) => void;
  center: { lat: number; lng: number };
  readOnly?: boolean;
  actions?: ReactNode;
}) {
  const [tab, setTab] = useState<"map" | "satellite">(readOnly ? "map" : "satellite");
  const el = useRef<HTMLDivElement>(null);
  const L = useRef<Leaflet | null>(null);
  const map = useRef<import("leaflet").Map | null>(null);
  const layer = useRef<import("leaflet").LayerGroup | null>(null);
  const bases = useRef<{ map: import("leaflet").Layer[]; satellite: import("leaflet").Layer[] } | null>(null);
  const latest = useRef({ corners, onChange, center });
  latest.current = { corners, onChange, center };
  const tabRef = useRef(tab);
  tabRef.current = tab;

  // Fit the building's corners (or the given centre when there are none yet).
  function recenter() {
    const leaflet = L.current;
    const m = map.current;
    if (!leaflet || !m) return;
    const filled = latest.current.corners.map(toPair).filter((c): c is Corner => c !== null);
    if (filled.length >= 2) m.fitBounds(leaflet.latLngBounds(filled), { padding: [40, 40], maxZoom: 20 });
    else m.setView(filled[0] ?? [latest.current.center.lat, latest.current.center.lng], 19);
  }

  // Create the map once.
  useEffect(() => {
    let cancelled = false;
    void import("leaflet").then((leaflet) => {
      if (cancelled || !el.current || map.current) return;
      L.current = leaflet;
      const m = leaflet.map(el.current, { zoomControl: true, attributionControl: true, maxZoom: 21 });
      bases.current = {
        map: [leaflet.tileLayer(STREETS, { maxZoom: 21, maxNativeZoom: 19, attribution: "© OpenStreetMap contributors" })],
        satellite: [
          leaflet.tileLayer(SATELLITE, { maxZoom: 21, maxNativeZoom: 19, attribution: "Imagery © Esri, Maxar, Earthstar Geographics" }),
          leaflet.tileLayer(LABELS, { maxZoom: 21, maxNativeZoom: 19 }),
        ],
      };
      bases.current[tabRef.current].forEach((l) => l.addTo(m));

      m.on("click", (e: import("leaflet").LeafletMouseEvent) => {
        const { corners: current, onChange: change } = latest.current;
        const i = current.findIndex((c) => !c.trim());
        if (!change || i === -1) return; // read-only, or all four set: drag a pin, or clear to start again
        change(current.map((c, j) => (j === i ? `${e.latlng.lat.toFixed(7)}, ${e.latlng.lng.toFixed(7)}` : c)));
      });
      map.current = m;
      layer.current = leaflet.layerGroup().addTo(m);
      recenter();
      draw();
    });
    return () => {
      cancelled = true;
      map.current?.remove();
      map.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- created once; later changes are drawn below
  }, []);

  // Redraw pins and the outline whenever the corners or the tab change.
  useEffect(() => {
    draw();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- draw reads the latest corners and tab from refs
  }, [corners, tab]);

  // Swap the base map when the tab changes.
  useEffect(() => {
    const m = map.current;
    if (!m || !bases.current) return;
    const off = tab === "map" ? bases.current.satellite : bases.current.map;
    off.forEach((l) => m.removeLayer(l));
    bases.current[tab].forEach((l) => l.addTo(m));
  }, [tab]);

  function draw() {
    const leaflet = L.current;
    const group = layer.current;
    if (!leaflet || !group) return;
    group.clearLayers();
    const { corners: current } = latest.current;

    current.forEach((text, i) => {
      const pair = toPair(text);
      if (!pair || (readOnly && tabRef.current === "map")) return;
      const pin = leaflet.marker(pair, {
        draggable: Boolean(latest.current.onChange),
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
        change?.(now.map((c, j) => (j === i ? `${p.lat.toFixed(7)}, ${p.lng.toFixed(7)}` : c)));
      });
      pin.addTo(group);
    });

    const rect = parseRectangle(current).corners;
    const filled = current.map(toPair).filter((c): c is Corner => c !== null);
    // Map tab: a pin on the office (the middle of its rectangle).
    if (tabRef.current === "map") {
      const c = latest.current.center;
      const at: Corner = rect ? [rect.reduce((t, p) => t + p[0], 0) / 4, rect.reduce((t, p) => t + p[1], 0) / 4] : [c.lat, c.lng];
      leaflet
        .marker(at, {
          interactive: false,
          icon: leaflet.divIcon({
            className: "",
            html: `<svg width="30" height="40" viewBox="0 0 30 40" style="filter:drop-shadow(0 2px 3px rgba(0,0,0,.4))"><path d="M15 39C15 39 28 24 28 14A13 13 0 0 0 2 14C2 24 15 39 15 39Z" fill="#050545" stroke="#fff" stroke-width="2"/><circle cx="15" cy="14" r="5" fill="#fff"/></svg>`,
            iconSize: [30, 40],
            iconAnchor: [15, 39],
          }),
        })
        .addTo(group);
    }
    if (rect) {
      leaflet.polygon(rect, { color: "#2ecc9a", weight: 3, fillOpacity: 0.15 }).addTo(group);
    } else if (filled.length >= 2) {
      leaflet.polyline(filled, { color: "#ff7a6b", weight: 2, dashArray: "6 6" }).addTo(group);
    }
  }

  const next = corners.findIndex((c) => !c.trim());
  return (
    <div className="space-y-1.5">
      <div className="relative">
        <div ref={el} className="h-72 w-full overflow-hidden rounded-xl ring-1 ring-lavender sm:h-80" style={{ zIndex: 0 }} />
        <div className="absolute left-1/2 top-2.5 z-[500] flex -translate-x-1/2 rounded-full bg-white/95 p-0.5 text-xs font-bold shadow ring-1 ring-lavender">
          {(["map", "satellite"] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className={`rounded-full px-3 py-1 capitalize transition ${tab === t ? "bg-navy text-white" : "text-navy hover:bg-lavender"}`}
            >
              {t}
            </button>
          ))}
        </div>
        {actions && <div className="absolute bottom-2.5 left-2.5 z-[500] flex gap-1.5">{actions}</div>}
        <button
          type="button"
          onClick={recenter}
          className="absolute right-2.5 top-2.5 z-[500] inline-flex items-center gap-1.5 rounded-full bg-white/95 px-3 py-1.5 text-xs font-bold text-navy shadow ring-1 ring-lavender hover:bg-lavender"
        >
          <LocateFixed className="size-3.5" strokeWidth={2.2} />
          Recenter
        </button>
      </div>
      {!readOnly && (
        <p className="text-[11px] text-graphite/65">
          {next === -1
            ? "All four corners set. Drag a numbered pin to fine-tune it, or clear the corners to start again."
            : `Zoom in on the building and tap its corner ${next + 1}. Drag a pin to fine-tune it.`}
        </p>
      )}
    </div>
  );
}
