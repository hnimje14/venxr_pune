"use client";

import { useActionState, useState } from "react";
import { LocateFixed } from "lucide-react";
import { Button } from "@/components/ui";
import { geoErrorMessage, parseCoordinatePair, RADIUS_MAX_M, RADIUS_MIN_M } from "@/lib/geo";
import { GeoError, getBestPosition, isIos } from "@/lib/geolocation";
import { saveOffice, type FormState } from "../actions";

type Office = { id: string; name: string; latitude: number; longitude: number; radius_m: number };

const INITIAL: FormState = { ok: false, message: null, errors: [] };
const INPUT =
  "h-11 rounded-2xl border border-periwinkle/80 bg-arctic/70 px-3.5 text-sm text-graphite outline-none transition-all focus:border-navy focus:bg-white focus:ring-4 focus:ring-lavender/70";
const LABEL = "flex flex-col gap-1.5 text-xs font-semibold uppercase tracking-wider text-navy/70";

export function OfficeForm({ office, onDone }: { office?: Office; onDone?: () => void }) {
  const [state, action, pending] = useActionState(async (prev: FormState, form: FormData) => {
    const next = await saveOffice(prev, form);
    if (next.ok && !office) {
      setLat("");
      setLng("");
      setGeoNote(null);
    }
    if (next.ok) onDone?.();
    return next;
  }, INITIAL);
  const [lat, setLat] = useState(office?.latitude.toString() ?? "");
  const [lng, setLng] = useState(office?.longitude.toString() ?? "");
  const [locating, setLocating] = useState(false);
  const [geoNote, setGeoNote] = useState<string | null>(null);

  function onCoordinatePaste(e: React.ClipboardEvent<HTMLInputElement>) {
    const pair = parseCoordinatePair(e.clipboardData.getData("text"));
    if (!pair) return;
    e.preventDefault();
    setLat(pair.lat.toString());
    setLng(pair.lng.toString());
    setGeoNote("Filled both from the pasted coordinates.");
  }

  async function useMyLocation() {
    setLocating(true);
    setGeoNote(null);
    try {
      const p = await getBestPosition();
      setLat(p.lat.toFixed(6));
      setLng(p.lng.toFixed(6));
      setGeoNote(`Location found (accurate to about ${Math.round(p.accuracy)} m). Stand in the middle of the office for the best result.`);
    } catch (err) {
      setGeoNote(err instanceof GeoError ? geoErrorMessage(err.kind, isIos()) : "Couldn't get your location.");
    } finally {
      setLocating(false);
    }
  }

  return (
    <form action={action} noValidate className="flex flex-col gap-3.5">
      {office && <input type="hidden" name="id" value={office.id} />}
      <label className={LABEL}>
        Office name
        <input name="name" required defaultValue={office?.name} placeholder="Pune office" className={INPUT} />
      </label>

      <Button type="button" variant="secondary" onClick={useMyLocation} disabled={locating}>
        <LocateFixed className="size-4" strokeWidth={2} />
        {locating ? "Finding you…" : "Use my current location"}
      </Button>
      {geoNote && <p className="text-xs text-graphite/75">{geoNote}</p>}

      <div className="grid grid-cols-2 gap-3">
        <label className={LABEL}>
          Latitude
          <input name="latitude" inputMode="decimal" required value={lat} onChange={(e) => setLat(e.target.value)} onPaste={onCoordinatePaste} className={INPUT} />
        </label>
        <label className={LABEL}>
          Longitude
          <input name="longitude" inputMode="decimal" required value={lng} onChange={(e) => setLng(e.target.value)} onPaste={onCoordinatePaste} className={INPUT} />
        </label>
      </div>
      <p className="-mt-1 text-[11px] text-graphite/60">
        Tip: long-press the office in Google Maps, copy coordinates, and paste into Latitude.
      </p>
      {lat && lng && (
        <a
          href={`https://www.google.com/maps?q=${lat},${lng}`}
          target="_blank"
          rel="noreferrer"
          className="text-xs font-semibold text-navy underline decoration-periwinkle underline-offset-4"
        >
          Check this point on Google Maps
        </a>
      )}

      <label className={LABEL}>
        Radius in metres ({RADIUS_MIN_M}–{RADIUS_MAX_M})
        <input
          name="radius_m"
          type="text"
          inputMode="numeric"
          required
          defaultValue={office?.radius_m ?? 150}
          onFocus={(e) => e.target.select()}
          className={INPUT}
        />
      </label>

      {state.errors.length > 0 && (
        <ul role="alert" className="rounded-2xl bg-coral/20 px-4 py-3 text-xs font-medium text-[#a3202a]">
          {state.errors.map((e) => (
            <li key={e}>{e}</li>
          ))}
        </ul>
      )}
      {state.message && <p className="rounded-2xl bg-emerald/15 px-4 py-3 text-xs font-medium text-[#02664b]">{state.message}</p>}

      <Button type="submit" disabled={pending}>
        {pending ? "Saving…" : office ? "Save changes" : "Add office"}
      </Button>
    </form>
  );
}
