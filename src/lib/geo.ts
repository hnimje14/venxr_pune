// Location rules shared by screens and tests. The database re-checks everything.

export const RADIUS_MIN_M = 25;
export const RADIUS_MAX_M = 5000;

export type OfficeInput = { name: string; latitude: number; longitude: number; radius_m: number };

/** "18,5204" (comma keyboards) → 18.5204; blank stays NaN. */
function toNumber(value: unknown): number {
  const s = String(value ?? "").trim().replace(",", ".");
  return s === "" ? NaN : Number(s);
}

/**
 * Reads "18.5204, 73.8567" as copied from Google Maps (long-press a point → tap the
 * coordinates). Returns null if the text isn't a coordinate pair.
 */
export function parseCoordinatePair(text: string): { lat: number; lng: number } | null {
  const m = text.trim().match(/^(-?\d+(?:\.\d+)?)\s*[,;\s]\s*(-?\d+(?:\.\d+)?)$/);
  if (!m) return null;
  const lat = Number(m[1]);
  const lng = Number(m[2]);
  return Math.abs(lat) <= 90 && Math.abs(lng) <= 180 ? { lat, lng } : null;
}

/** Validates the office form. Returns the cleaned office or a list of problems. */
export function parseOffice(raw: Record<string, unknown>): { office?: OfficeInput; errors: string[] } {
  const errors: string[] = [];
  const name = String(raw.name ?? "").trim();
  const latitude = toNumber(raw.latitude);
  const longitude = toNumber(raw.longitude);
  const radius = toNumber(raw.radius_m);

  if (!name) errors.push("Give the office a name.");
  if (!Number.isFinite(latitude) || latitude < -90 || latitude > 90) {
    errors.push("Latitude must be a number between -90 and 90.");
  }
  if (!Number.isFinite(longitude) || longitude < -180 || longitude > 180) {
    errors.push("Longitude must be a number between -180 and 180.");
  }
  if (!Number.isInteger(radius) || radius < RADIUS_MIN_M || radius > RADIUS_MAX_M) {
    errors.push(`Radius must be a whole number of metres from ${RADIUS_MIN_M} to ${RADIUS_MAX_M}.`);
  }
  if (errors.length) return { errors };
  return { office: { name, latitude, longitude, radius_m: radius }, errors };
}

/** Great-circle distance in metres. */
export function distanceMetres(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const R = 6371000;
  const rad = (d: number) => (d * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

export function formatDistance(metres: number): string {
  return metres < 1000 ? `${Math.round(metres)} m` : `${(metres / 1000).toFixed(1)} km`;
}

export type GeoErrorKind = "denied" | "unavailable" | "timeout" | "unsupported" | "insecure";

/** What to tell the user when the phone can't give a location. */
export function geoErrorMessage(kind: GeoErrorKind, isIos: boolean): string {
  switch (kind) {
    case "denied":
      return isIos
        ? "Location is blocked. Open Settings → Privacy & Security → Location Services → Safari Websites → While Using, then try again."
        : "Location is blocked. Tap the lock icon next to the address (or Settings → Apps → Chrome → Permissions → Location) and allow it, then try again.";
    case "unavailable":
      return "Your phone couldn't find its location. Turn on Location (GPS) and try again near a window.";
    case "timeout":
      return "Finding your location took too long. Move near a window and try again.";
    case "insecure":
      return "Location only works on the secure (https) version of the app.";
    case "unsupported":
      return "This browser can't share location. Open the app in Chrome (Android) or Safari (iPhone).";
  }
}

/** OpenStreetMap iframe URL centered on (lat, lng) with zoom padding scaled to radiusM. */
export function osmEmbedUrl(lat: number, lng: number, radiusM = 150): string | null {
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) return null;
  const spanM = Math.max(radiusM * 3, 450);
  const dLat = spanM / 111320;
  const dLng = spanM / (111320 * Math.max(0.2, Math.cos((lat * Math.PI) / 180)));
  const minLng = (lng - dLng).toFixed(6);
  const minLat = (lat - dLat).toFixed(6);
  const maxLng = (lng + dLng).toFixed(6);
  const maxLat = (lat + dLat).toFixed(6);
  return `https://www.openstreetmap.org/export/embed.html?bbox=${minLng},${minLat},${maxLng},${maxLat}&layer=mapnik&marker=${lat.toFixed(6)},${lng.toFixed(6)}`;
}
