"use client";

import { useActionState, useState } from "react";
import { ExternalLink, LocateFixed, MapPin, Pencil, Plus, ShieldCheck, Trash2 } from "lucide-react";
import { deleteOffice, saveOffice, type FormState } from "@/app/(app)/admin/actions";
import { Button, Card, Chip } from "@/components/ui";
import { geoErrorMessage, parseRectangle, type LatLng } from "@/lib/geo";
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
const PUNE = { lat: 18.5204, lng: 73.8567 };
const hasRect = (o?: OfficeLocation) => o?.corners?.length === 4;

/**
 * Office geofences, under Attendance (super-admin) and /admin/offices. Every office is a
 * rectangle of 4 corners (decision-log #50): tap them on the satellite map, paste them from
 * Google Maps, or stand at each corner and tap Here.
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

  const [draftName, setDraftName] = useState(selectedOffice?.name ?? "");
  const [draftCorners, setDraftCorners] = useState<string[]>(cornerTexts(selectedOffice));
  const [cornerBusy, setCornerBusy] = useState<number | null>(null);
  const [geoNote, setGeoNote] = useState<string | null>(null);

  function selectOffice(o: OfficeLocation) {
    setSelectedId(o.id);
    setDraftName(o.name);
    setDraftCorners(cornerTexts(o));
    setGeoNote(null);
    setEditing(false);
  }

  function startNewOffice() {
    setSelectedId("new");
    setDraftName("");
    setDraftCorners(EMPTY_CORNERS);
    setGeoNote(null);
    setEditing(true);
  }

  function startEdit(o: OfficeLocation) {
    setSelectedId(o.id);
    setDraftName(o.name);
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

  async function captureCorner(i: number) {
    setCornerBusy(i);
    setGeoNote(null);
    try {
      const p = await getBestPosition();
      setDraftCorners((c) => c.map((v, j) => (j === i ? `${p.lat.toFixed(6)}, ${p.lng.toFixed(6)}` : v)));
      setGeoNote(`Corner ${i + 1} captured (accuracy ~${Math.round(p.accuracy)} m). The satellite map is usually more accurate.`);
    } catch (err) {
      setGeoNote(err instanceof GeoError ? geoErrorMessage(err.kind, isIos()) : "Couldn't get your location.");
    } finally {
      setCornerBusy(null);
    }
  }

  const rectCheck = parseRectangle(draftCorners);
  const draftRect = rectCheck.corners ?? null;
  // Where the map opens when there are no corners yet: the office's old centre, another office, or Pune.
  const base = selectedOffice ?? offices[0];
  const mapCenter = base ? { lat: base.latitude, lng: base.longitude } : PUNE;
  const showForm = !readOnly && (editing || isNewMode);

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
                ? "Staff can check in only inside one of these office areas (or on approved WFH)."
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
                {!hasRect(o) && (
                  <span className={`rounded-full px-1.5 py-0.5 text-[10px] ${active ? "bg-white/20 text-white" : "bg-coral/20 text-[#a3202a]"}`}>
                    no corners
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}

      {/* The selected office's rectangle on the satellite map */}
      {!showForm && selectedOffice && (
        <div className="relative">
          <CornerPickerMap key={selectedOffice.id} corners={cornerTexts(selectedOffice)} center={mapCenter} readOnly />
          <div className="pointer-events-none absolute left-12 top-2.5 z-[500] inline-flex items-center gap-1.5 rounded-full bg-navy/90 px-3 py-1 text-[11px] font-semibold text-white shadow">
            <ShieldCheck className="size-3.5 text-emerald" />
            <span>{selectedOffice.name}</span>
          </div>
        </div>
      )}

      {!readOnly && !showForm && selectedOffice && !hasRect(selectedOffice) && (
        <button
          type="button"
          onClick={() => startEdit(selectedOffice)}
          className="rounded-2xl bg-coral/15 px-4 py-3 text-left text-xs font-medium text-[#a3202a] ring-1 ring-coral/30"
        >
          <strong>{selectedOffice.name} has no corners yet.</strong> Tap here to enter its 4 corners, so check-in and automatic
          check-out follow the building.
        </button>
      )}

      {/* Selected office actions when not editing */}
      {!showForm && selectedOffice && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-arctic/80 px-4 py-3 ring-1 ring-lavender">
          <div className="text-xs">
            <p className="font-bold text-navy">{selectedOffice.name}</p>
            {hasRect(selectedOffice) && (
              <p className="mt-0.5 text-graphite/65 tabular-nums">
                Corners: {selectedOffice.corners!.map(([a, b]) => `${a.toFixed(6)}, ${b.toFixed(6)}`).join(" · ")}
              </p>
            )}
            <a
              href={`https://www.google.com/maps?q=${selectedOffice.latitude},${selectedOffice.longitude}`}
              target="_blank"
              rel="noreferrer"
              className="mt-1 inline-flex items-center gap-1 font-semibold text-navy underline decoration-periwinkle underline-offset-4"
            >
              Open in Google Maps
              <ExternalLink className="size-3" />
            </a>
          </div>
          {!readOnly && (
            <div className="flex items-center gap-2">
              <Button type="button" variant="secondary" className="min-h-9 px-3.5 text-xs" onClick={() => startEdit(selectedOffice)}>
                <Pencil className="size-3.5" />
                {hasRect(selectedOffice) ? "Edit corners" : "Set 4 corners"}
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

      {/* Add / edit an office: name, then the four corners */}
      {showForm && (
        <form action={action} noValidate className="flex flex-col gap-3.5 rounded-2xl border border-lavender bg-arctic/70 p-4">
          {!isNewMode && selectedOffice && <input type="hidden" name="id" value={selectedOffice.id} />}
          <div className="flex items-center justify-between">
            <p className="text-xs font-bold uppercase tracking-wider text-navy">
              {isNewMode ? "Add office" : `Edit ${selectedOffice?.name}`}
            </p>
            {offices.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setEditing(false);
                  if (selectedOffice) selectOffice(selectedOffice);
                  else setSelectedId(offices[0].id);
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

          <div className="space-y-2 rounded-xl bg-white p-3 ring-1 ring-lavender">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-navy/75">4 corners of the office</p>
              <p className="mt-0.5 text-[11px] text-graphite/60">
                Go round the building in order. Paste &ldquo;lat, lng&rdquo; from Google Maps (right-click a corner on the satellite
                view), tap the corners on the map below, or stand at each corner and tap <strong>Here</strong>.
              </p>
            </div>
            <div className="grid gap-2 sm:grid-cols-2">
              {draftCorners.map((value, i) => (
                <label key={i} className={LABEL}>
                  Corner {i + 1}
                  <span className="flex gap-1.5">
                    <input
                      name={`corner_${i + 1}`}
                      inputMode="decimal"
                      value={value}
                      placeholder="lat, lng  e.g. 18.564097, 73.778420"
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
            {geoNote && <p className="text-xs font-medium text-navy/80">{geoNote}</p>}
            {rectCheck.error && draftCorners.some((c) => c.trim()) && (
              <p className="text-xs font-medium text-[#a3202a]">{rectCheck.error}</p>
            )}
            {draftRect && <p className="text-xs font-medium text-[#02664b]">These corners form a rectangle.</p>}
            {draftCorners.some((c) => c.trim()) && (
              <button type="button" onClick={() => setDraftCorners(EMPTY_CORNERS)} className="text-xs font-semibold text-navy/70 hover:text-navy">
                Clear corners
              </button>
            )}
            <CornerPickerMap key={selectedOffice?.id ?? "new"} corners={draftCorners} onChange={setDraftCorners} center={mapCenter} />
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
            <Button type="submit" disabled={pending || !draftRect} className="min-h-10 px-6 text-xs">
              {pending ? "Saving…" : isNewMode ? "Save office" : "Update office"}
            </Button>
          </div>
        </form>
      )}
    </Card>
  );
}
