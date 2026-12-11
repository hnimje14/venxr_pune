"use client";

import { useActionState, useState } from "react";
import { ExternalLink, LocateFixed, MapPin, Pencil, Plus, ShieldCheck, Trash2 } from "lucide-react";
import { deleteOffice, saveOffice, type FormState } from "@/app/(app)/admin/actions";
import { Button, Card, Chip } from "@/components/ui";
import { geoErrorMessage, osmEmbedUrl, parseCoordinatePair, parseRectangle, RADIUS_MAX_M, RADIUS_MIN_M, type LatLng } from "@/lib/geo";
import { GeoError, getBestPosition, isIos } from "@/lib/geolocation";
import { CornerPickerMap } from "./corner-picker-map";

export type OfficeLocation = {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  radius_m: number;
  corners?: LatLng[] | null;
};

const EMPTY_CORNERS = ["", "", "", ""];
const cornerTexts = (o?: OfficeLocation) =>
  o?.corners?.length === 4 ? o.corners.map(([lat, lng]) => `${lat}, ${lng}`) : EMPTY_CORNERS;

const INITIAL: FormState = { ok: false, message: null, errors: [] };
const INPUT =
  "h-10 w-full rounded-xl border border-periwinkle/80 bg-arctic/70 px-3 text-sm text-graphite outline-none transition-all focus:border-navy focus:bg-white focus:ring-2 focus:ring-lavender";
const LABEL = "flex flex-col gap-1 text-[11px] font-bold uppercase tracking-wider text-navy/70";
const RADIUS_PRESETS = [50, 100, 150, 300, 500];

/**
 * Multi-office location & geofence manager used under Attendance (for super_admin)
 * and /admin/offices: interactive OSM map preview, radius slider, GPS capture, and CRUD.
 */
export function OfficeMapManager({
  offices,
  readOnly = false,
}: {
  offices: OfficeLocation[];
  readOnly?: boolean;
}) {
  const [selectedId, setSelectedId] = useState<string | "new">(offices[0]?.id ?? "new");
  const [editing, setEditing] = useState(offices.length === 0 && !readOnly);

  const selectedOffice = selectedId === "new" ? undefined : offices.find((o) => o.id === selectedId) ?? offices[0];
  const isNewMode = !readOnly && (selectedId === "new" || offices.length === 0);

  // Live coordinates + radius drive the embedded map preview even while editing/adding.
  const [draftName, setDraftName] = useState(selectedOffice?.name ?? "");
  const [draftLat, setDraftLat] = useState(selectedOffice ? String(selectedOffice.latitude) : "18.520400");
  const [draftLng, setDraftLng] = useState(selectedOffice ? String(selectedOffice.longitude) : "73.856700");
  const [draftRadius, setDraftRadius] = useState(selectedOffice?.radius_m ?? 150);
  const [draftCorners, setDraftCorners] = useState<string[]>(cornerTexts(selectedOffice));
  const [cornerBusy, setCornerBusy] = useState<number | null>(null);
  const [locating, setLocating] = useState(false);
  const [geoNote, setGeoNote] = useState<string | null>(null);

  function selectOffice(o: OfficeLocation) {
    setSelectedId(o.id);
    setDraftName(o.name);
    setDraftLat(String(o.latitude));
    setDraftLng(String(o.longitude));
    setDraftRadius(o.radius_m);
    setDraftCorners(cornerTexts(o));
    setGeoNote(null);
    setEditing(false);
  }

  function startNewOffice() {
    setSelectedId("new");
    setDraftName("");
    setDraftLat("18.520400");
    setDraftLng("73.856700");
    setDraftRadius(150);
    setDraftCorners(EMPTY_CORNERS);
    setGeoNote(null);
    setEditing(true);
  }

  function startEdit(o: OfficeLocation) {
    setSelectedId(o.id);
    setDraftName(o.name);
    setDraftLat(String(o.latitude));
    setDraftLng(String(o.longitude));
    setDraftRadius(o.radius_m);
    setDraftCorners(cornerTexts(o));
    setGeoNote(null);
    setEditing(true);
  }

  const [state, action, pending] = useActionState(async (prev: FormState, form: FormData) => {
    const next = await saveOffice(prev, form);
    if (next.ok) {
      setEditing(false);
      setGeoNote(null);
      if (isNewMode) setSelectedId(offices[0]?.id ?? "new");
    }
    return next;
  }, INITIAL);

  function onCoordinatePaste(e: React.ClipboardEvent<HTMLInputElement>) {
    const pair = parseCoordinatePair(e.clipboardData.getData("text"));
    if (!pair) return;
    e.preventDefault();
    setDraftLat(pair.lat.toFixed(6));
    setDraftLng(pair.lng.toFixed(6));
    setGeoNote("Filled Latitude & Longitude from pasted coordinates.");
  }

  async function captureCorner(i: number) {
    setCornerBusy(i);
    setGeoNote(null);
    try {
      const p = await getBestPosition();
      setDraftCorners((c) => c.map((v, j) => (j === i ? `${p.lat.toFixed(6)}, ${p.lng.toFixed(6)}` : v)));
      setGeoNote(`Corner ${i + 1} captured (accuracy ~${Math.round(p.accuracy)} m).`);
    } catch (err) {
      setGeoNote(err instanceof GeoError ? geoErrorMessage(err.kind, isIos()) : "Couldn't get your location.");
    } finally {
      setCornerBusy(null);
    }
  }

  const rectCheck = parseRectangle(draftCorners);
  const draftRect = rectCheck.corners ?? null;

  async function useMyLocation() {
    setLocating(true);
    setGeoNote(null);
    try {
      const p = await getBestPosition();
      setDraftLat(p.lat.toFixed(6));
      setDraftLng(p.lng.toFixed(6));
      setGeoNote(`Captured your GPS position (accuracy ~${Math.round(p.accuracy)} m).`);
    } catch (err) {
      setGeoNote(err instanceof GeoError ? geoErrorMessage(err.kind, isIos()) : "Couldn't get your location.");
    } finally {
      setLocating(false);
    }
  }

  const centre = (c: LatLng[]) => [c.reduce((s, p) => s + p[0], 0) / 4, c.reduce((s, p) => s + p[1], 0) / 4];
  const mapLat = editing || isNewMode ? (draftRect ? centre(draftRect)[0] : Number(draftLat)) : (selectedOffice?.latitude ?? 18.5204);
  const mapLng = editing || isNewMode ? (draftRect ? centre(draftRect)[1] : Number(draftLng)) : (selectedOffice?.longitude ?? 73.8567);
  const areaLabel = (o?: OfficeLocation) => (o?.corners?.length === 4 ? "rectangle" : `${o?.radius_m ?? 150} m radius`);
  const mapRadius = editing || isNewMode ? draftRadius : (selectedOffice?.radius_m ?? 150);
  const mapSrc = osmEmbedUrl(mapLat, mapLng, mapRadius);

  return (
    <Card className="flex flex-col gap-4 border border-lavender p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-navy text-white">
            <MapPin className="size-5" />
          </span>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-bold text-navy">Location-based attendance &amp; offices</h2>
              <Chip tone={readOnly ? "neutral" : "badge"}>
                {readOnly ? "View only" : "Super Admin setup"}
              </Chip>
            </div>
            <p className="text-xs text-graphite/65">
              {readOnly
                ? "Staff can check in only inside one of these office geofences (or on approved WFH)."
                : "Draw each office as a rectangle (4 corners, as tight as possible). People are checked out about a minute after they leave it."}
            </p>
          </div>
        </div>
        {!readOnly && (
          <Button type="button" variant="secondary" className="min-h-9 px-4 text-xs" onClick={startNewOffice}>
            <Plus className="size-3.5" />
            Add office
          </Button>
        )}
      </div>

      {/* Multi-office pill switcher */}
      {offices.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {offices.map((o) => {
            const active = !isNewMode && selectedOffice?.id === o.id;
            return (
              <button
                key={o.id}
                type="button"
                onClick={() => selectOffice(o)}
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                  active
                    ? "bg-navy text-white shadow-sm"
                    : "bg-arctic text-navy ring-1 ring-lavender hover:bg-lavender/60"
                }`}
              >
                <MapPin className="size-3" />
                <span>{o.name}</span>
                <span className={`rounded-full px-1.5 py-0.5 text-[10px] ${active ? "bg-white/20 text-white" : "bg-white text-navy/70"}`}>
                  {o.corners?.length === 4 ? "▭" : `${o.radius_m} m`}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* Embedded Live Map Preview */}
      {mapSrc ? (
        <div className="relative overflow-hidden rounded-2xl border border-periwinkle/80 bg-arctic">
          <iframe
            title="Office geofence map"
            src={mapSrc}
            className="h-56 w-full border-0 sm:h-64"
            loading="lazy"
          />
          {/* Subtle geofence summary overlay */}
          <div className="pointer-events-none absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-navy/90 px-3 py-1 text-[11px] font-semibold text-white shadow">
            <ShieldCheck className="size-3.5 text-emerald" />
            <span>
              {editing || isNewMode
                ? `${draftName || "New office"} · ${draftRect ? "rectangle" : `${mapRadius} m radius`}`
                : `${selectedOffice?.name} · ${areaLabel(selectedOffice)}`}
            </span>
          </div>
          <a
            href={`https://www.google.com/maps?q=${mapLat},${mapLng}`}
            target="_blank"
            rel="noreferrer"
            className="absolute bottom-3 right-3 inline-flex items-center gap-1 rounded-full bg-white/95 px-3 py-1.5 text-xs font-bold text-navy shadow ring-1 ring-lavender hover:bg-lavender"
          >
            Open in Google Maps
            <ExternalLink className="size-3" />
          </a>
        </div>
      ) : (
        <div className="rounded-2xl bg-arctic px-4 py-5 text-center text-xs text-graphite/60 ring-1 ring-lavender">
          Enter valid coordinates to preview the office pin on the map.
        </div>
      )}

      {!readOnly && !editing && !isNewMode && selectedOffice && selectedOffice.corners?.length !== 4 && (
        <button
          type="button"
          onClick={() => startEdit(selectedOffice)}
          className="rounded-2xl bg-coral/15 px-4 py-3 text-left text-xs font-medium text-[#a3202a] ring-1 ring-coral/30"
        >
          <strong>{selectedOffice.name} still uses a {selectedOffice.radius_m} m circle.</strong> Tap here to enter its 4 corners, so
          check-in and automatic check-out follow the building&rsquo;s rectangle.
        </button>
      )}

      {/* Selected Office Actions when not editing */}
      {!editing && !isNewMode && selectedOffice && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-arctic/80 px-4 py-3 ring-1 ring-lavender">
          <div className="text-xs">
            <p className="font-bold text-navy">{selectedOffice.name}</p>
            <p className="mt-0.5 text-graphite/65 tabular-nums">
              Coordinates: {selectedOffice.latitude.toFixed(5)}, {selectedOffice.longitude.toFixed(5)} · Geofence:{" "}
              <strong className="text-navy">
                {selectedOffice.corners?.length === 4
                  ? `rectangle (${selectedOffice.corners.map(([a, b]) => `${a.toFixed(5)}, ${b.toFixed(5)}`).join(" · ")})`
                  : `${selectedOffice.radius_m} m`}
              </strong>
            </p>
          </div>
          {!readOnly && (
            <div className="flex items-center gap-2">
              <Button type="button" variant="secondary" className="min-h-9 px-3.5 text-xs" onClick={() => startEdit(selectedOffice)}>
                <Pencil className="size-3.5" />
                {selectedOffice.corners?.length === 4 ? "Edit corners" : "Set 4 corners"}
              </Button>
              <form
                action={deleteOffice}
                onSubmit={(e) => {
                  if (!confirm(`Delete ${selectedOffice.name}? Check-ins there will stop working.`)) e.preventDefault();
                }}
              >
                <input type="hidden" name="id" value={selectedOffice.id} />
                <Button type="submit" variant="danger" className="min-h-9 px-3.5 text-xs">
                  <Trash2 className="size-3.5" />
                  Delete
                </Button>
              </form>
            </div>
          )}
        </div>
      )}

      {/* Super-Admin Add / Edit Office + Radius Form */}
      {!readOnly && (editing || isNewMode) && (
        <form action={action} noValidate className="flex flex-col gap-3.5 rounded-2xl border border-lavender bg-arctic/70 p-4">
          {!isNewMode && selectedOffice && <input type="hidden" name="id" value={selectedOffice.id} />}
          <div className="flex items-center justify-between">
            <p className="text-xs font-bold uppercase tracking-wider text-navy">
              {isNewMode ? "Add office location" : `Edit ${selectedOffice?.name}`}
            </p>
            {offices.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setEditing(false);
                  if (selectedOffice) selectOffice(selectedOffice);
                }}
                className="text-xs font-semibold text-navy/70 hover:text-navy"
              >
                Cancel
              </button>
            )}
          </div>

          <label className={LABEL}>
            Office name
            <input
              name="name"
              required
              value={draftName}
              onChange={(e) => setDraftName(e.target.value)}
              placeholder="e.g. Pune HQ · Baner"
              className={INPUT}
            />
          </label>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <Button type="button" variant="secondary" className="min-h-9 px-4 text-xs" onClick={useMyLocation} disabled={locating}>
              <LocateFixed className="size-3.5" />
              {locating ? "Finding GPS…" : "Use my current location"}
            </Button>
            <span className="text-[11px] text-graphite/60">Or paste lat, lng from Google Maps</span>
          </div>
          {geoNote && <p className="text-xs font-medium text-navy/80">{geoNote}</p>}

          <div className="grid grid-cols-2 gap-3">
            <label className={LABEL}>
              Latitude
              <input
                name="latitude"
                inputMode="decimal"
                required
                value={draftLat}
                onChange={(e) => setDraftLat(e.target.value)}
                onPaste={onCoordinatePaste}
                className={INPUT}
              />
            </label>
            <label className={LABEL}>
              Longitude
              <input
                name="longitude"
                inputMode="decimal"
                required
                value={draftLng}
                onChange={(e) => setDraftLng(e.target.value)}
                onPaste={onCoordinatePaste}
                className={INPUT}
              />
            </label>
          </div>

          <div className="space-y-2 rounded-xl bg-white p-3 ring-1 ring-lavender">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-navy/75">
                Check-in radius ({RADIUS_MIN_M}–{RADIUS_MAX_M} m)
              </span>
              <span className="text-sm font-bold text-navy tabular-nums">{draftRadius} m</span>
            </div>
            <input
              type="range"
              min={RADIUS_MIN_M}
              max={1000}
              step={25}
              value={Math.min(Math.max(draftRadius, RADIUS_MIN_M), 1000)}
              onChange={(e) => setDraftRadius(Number(e.target.value))}
              className="w-full accent-navy"
            />
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-1.5">
                {RADIUS_PRESETS.map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setDraftRadius(r)}
                    className={`rounded-full px-2.5 py-1 text-[11px] font-bold transition ${
                      draftRadius === r ? "bg-navy text-white" : "bg-lavender/70 text-navy hover:bg-periwinkle/60"
                    }`}
                  >
                    {r} m
                  </button>
                ))}
              </div>
              <input
                name="radius_m"
                type="number"
                min={RADIUS_MIN_M}
                max={RADIUS_MAX_M}
                required
                value={draftRadius}
                onChange={(e) => setDraftRadius(Number(e.target.value) || RADIUS_MIN_M)}
                aria-label="Custom radius in metres"
                className="h-8 w-24 rounded-lg border border-periwinkle px-2 text-right text-xs font-bold text-navy"
              />
            </div>
          </div>

          <div className="space-y-2 rounded-xl bg-white p-3 ring-1 ring-lavender">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-navy/75">Rectangle: 4 corners (recommended)</p>
              <p className="mt-0.5 text-[11px] text-graphite/60">
                Tap the four corners of the building on the satellite map (most accurate), or paste &ldquo;lat, lng&rdquo; from Google
                Maps, or stand outside at each corner and tap <strong>Here</strong>. With all four filled, the rectangle replaces the
                radius, and people are checked out about a minute after they leave it.
              </p>
            </div>
            <CornerPickerMap
              corners={draftCorners}
              onChange={setDraftCorners}
              center={{
                lat: Number.isFinite(Number(draftLat)) ? Number(draftLat) : 18.5204,
                lng: Number.isFinite(Number(draftLng)) ? Number(draftLng) : 73.8567,
              }}
            />
            <div className="grid gap-2 sm:grid-cols-2">
              {draftCorners.map((value, i) => (
                <label key={i} className={LABEL}>
                  Corner {i + 1}
                  <span className="flex gap-1.5">
                    <input
                      name={`corner_${i + 1}`}
                      inputMode="decimal"
                      value={value}
                      placeholder="18.520400, 73.856700"
                      onChange={(e) => setDraftCorners((c) => c.map((v, j) => (j === i ? e.target.value : v)))}
                      className={INPUT}
                    />
                    <Button
                      type="button"
                      variant="secondary"
                      className="min-h-10 shrink-0 px-3 text-xs"
                      onClick={() => captureCorner(i)}
                      disabled={cornerBusy !== null}
                    >
                      <LocateFixed className="size-3.5" />
                      {cornerBusy === i ? "…" : "Here"}
                    </Button>
                  </span>
                </label>
              ))}
            </div>
            {rectCheck.error && draftCorners.some((c) => c.trim()) && (
              <p className="text-xs font-medium text-[#a3202a]">{rectCheck.error}</p>
            )}
            {draftRect && <p className="text-xs font-medium text-[#02664b]">These corners form a rectangle.</p>}
            {draftCorners.some((c) => c.trim()) && (
              <button type="button" onClick={() => setDraftCorners(EMPTY_CORNERS)} className="text-xs font-semibold text-navy/70 hover:text-navy">
                Clear corners (use the radius instead)
              </button>
            )}
          </div>

          {state.errors.length > 0 && (
            <ul role="alert" className="rounded-xl bg-coral/20 px-3.5 py-2.5 text-xs font-medium text-[#a3202a]">
              {state.errors.map((err) => (
                <li key={err}>{err}</li>
              ))}
            </ul>
          )}
          {state.message && (
            <p className="rounded-xl bg-emerald/15 px-3.5 py-2.5 text-xs font-medium text-[#02664b]">{state.message}</p>
          )}

          <div className="flex justify-end gap-2">
            <Button type="submit" disabled={pending} className="min-h-10 px-6 text-xs">
              {pending ? "Saving…" : isNewMode ? "Save office location" : "Update office"}
            </Button>
          </div>
        </form>
      )}
    </Card>
  );
}
