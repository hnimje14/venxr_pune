// Location rules shared by screens and tests. The database re-checks everything.

export const RADIUS_MIN_M = 25;
export const RADIUS_MAX_M = 5000;

export type LatLng = [number, number];
export type OfficeInput = { name: string; latitude: number; longitude: number; radius_m: number; corners: LatLng[] | null };
/** An office's area: four corners (a rectangle) when set, otherwise centre + radius. */
export type OfficeArea = { latitude: number; longitude: number; radius_m: number; corners?: LatLng[] | null };

/** Check-in needs a reading this accurate or better (metres; check_in() in 0034). */
export const CHECKIN_MAX_ACCURACY_M = 30;
/** How far beyond the office edge a check-in reading may be, at most (metres; 0034). */
export const CHECKIN_EDGE_ALLOWANCE_M = 20;
/** How long the phone keeps improving its GPS fix before checking in. */
export const BEST_FIX_WINDOW_MS = 15_000;
/** Stop early once a reading is this accurate. */
export const GOOD_FIX_M = 10;

type Fix = { accuracy: number };

/** Keeps the more accurate of two readings (the first one wins a tie). */
export function betterFix<T extends Fix>(best: T | null, next: T): T {
  return !best || next.accuracy < best.accuracy ? next : best;
}

/** Whether to stop collecting readings: good enough already, or the window has run out. */
export function fixDone(best: Fix | null, elapsedMs: number, windowMs = BEST_FIX_WINDOW_MS, goodM = GOOD_FIX_M): boolean {
  return (best !== null && best.accuracy <= goodM) || elapsedMs >= windowMs;
}

/** Seconds outside every office before the app checks someone out (the server allows 50 s). */
export const AUTO_CHECKOUT_SECONDS = 60;
/** Corners must meet at 90° ± this many degrees to count as a rectangle. */
const RIGHT_ANGLE_TOLERANCE_DEG = 12;
const CORNER_FIELDS = ["corner_1", "corner_2", "corner_3", "corner_4"] as const;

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

/** Local flat projection in metres around `origin` (accurate for building-sized areas). */
function toMetres(p: LatLng, origin: LatLng): { x: number; y: number } {
  const kLat = 111320;
  const kLng = kLat * Math.cos((origin[0] * Math.PI) / 180);
  return { x: (p[1] - origin[1]) * kLng, y: (p[0] - origin[0]) * kLat };
}

/**
 * Checks four corners form a rectangle (any order) and returns them in order around it,
 * or a problem to show the super-admin.
 */
export function parseRectangle(texts: string[]): { corners?: LatLng[]; error?: string } {
  const filled = texts.map((s) => s.trim()).filter(Boolean);
  if (filled.length === 0) return {};
  if (filled.length !== 4) return { error: "Enter all four corners, or none to use the radius." };
  const points: LatLng[] = [];
  for (const [i, text] of filled.entries()) {
    const pair = parseCoordinatePair(text);
    if (!pair) return { error: `Corner ${i + 1} isn't a "lat, lng" pair.` };
    points.push([pair.lat, pair.lng]);
  }
  const centre: LatLng = [points.reduce((s, p) => s + p[0], 0) / 4, points.reduce((s, p) => s + p[1], 0) / 4];
  const angle = (p: LatLng) => {
    const m = toMetres(p, centre);
    return Math.atan2(m.y, m.x);
  };
  const ordered = [...points].sort((a, b) => angle(a) - angle(b));
  const m = ordered.map((p) => toMetres(p, ordered[0]));
  for (let i = 0; i < 4; i++) {
    const a = m[(i + 3) % 4], b = m[i], c = m[(i + 1) % 4];
    const u = { x: a.x - b.x, y: a.y - b.y }, v = { x: c.x - b.x, y: c.y - b.y };
    const lu = Math.hypot(u.x, u.y), lv = Math.hypot(v.x, v.y);
    if (lu < 5 || lv < 5) return { error: "Corners must be at least 5 m apart." };
    const deg = (Math.acos((u.x * v.x + u.y * v.y) / (lu * lv)) * 180) / Math.PI;
    if (Math.abs(deg - 90) > RIGHT_ANGLE_TOLERANCE_DEG) {
      return { error: `These corners don't form a rectangle (one corner is ${Math.round(deg)}°, not about 90°).` };
    }
  }
  return { corners: ordered.map(([lat, lng]) => [Number(lat.toFixed(7)), Number(lng.toFixed(7))] as LatLng) };
}

/** Metres outside an office's area: <= 0 inside, > 0 outside. Mirrors office_outside_m(). */
export function outsideMetres(office: OfficeArea, pos: { lat: number; lng: number }): number {
  const corners = office.corners;
  if (!corners || corners.length !== 4) {
    return distanceMetres(pos, { lat: office.latitude, lng: office.longitude }) - office.radius_m;
  }
  const origin = corners[0];
  const pts = corners.map((c) => toMetres(c, origin));
  const p = toMetres([pos.lat, pos.lng], origin);
  let inside = false;
  let best = Infinity;
  for (let i = 0; i < 4; i++) {
    const a = pts[i], b = pts[(i + 1) % 4];
    if (a.y > p.y !== b.y > p.y && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x) inside = !inside;
    const dx = b.x - a.x, dy = b.y - a.y;
    const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy || 1)));
    best = Math.min(best, Math.hypot(p.x - a.x - t * dx, p.y - a.y - t * dy));
  }
  return inside ? -best : best;
}

/**
 * true = clearly outside every office (even allowing for GPS error), false = at an
 * office, null = reading too imprecise to tell (ignored). Mirrors auto_check_out().
 */
export function outsideAllOffices(pos: { lat: number; lng: number; accuracy: number }, offices: OfficeArea[]): boolean | null {
  if (pos.accuracy > 100 || offices.length === 0) return null;
  return offices.every((o) => outsideMetres(o, pos) - pos.accuracy > 0);
}

/** Whether someone seen outside since `outsideSince` should now be checked out. */
export function autoCheckoutDue(outsideSince: number | null, now: number, seconds = AUTO_CHECKOUT_SECONDS): boolean {
  return outsideSince !== null && now - outsideSince >= seconds * 1000;
}

/** Validates the office form. Returns the cleaned office or a list of problems. */
export function parseOffice(raw: Record<string, unknown>): { office?: OfficeInput; errors: string[] } {
  const errors: string[] = [];
  const name = String(raw.name ?? "").trim();
  const rect = parseRectangle(CORNER_FIELDS.map((f) => String(raw[f] ?? "")));
  if (!name) errors.push("Give the office a name.");
  if (rect.error) errors.push(rect.error);
  if (rect.corners) {
    // Centre and radius follow the rectangle, for the map preview and older screens.
    if (errors.length) return { errors };
    const c = rect.corners;
    const latitude = Number((c.reduce((s, p) => s + p[0], 0) / 4).toFixed(7));
    const longitude = Number((c.reduce((s, p) => s + p[1], 0) / 4).toFixed(7));
    const half = Math.max(...c.map((p) => distanceMetres({ lat: latitude, lng: longitude }, { lat: p[0], lng: p[1] })));
    const radius_m = Math.min(RADIUS_MAX_M, Math.max(RADIUS_MIN_M, Math.ceil(half)));
    return { office: { name, latitude, longitude, radius_m, corners: c }, errors };
  }

  const latitude = toNumber(raw.latitude);
  const longitude = toNumber(raw.longitude);
  const radius = toNumber(raw.radius_m);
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
  return { office: { name, latitude, longitude, radius_m: radius, corners: null }, errors };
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

export type GeoErrorKind = "denied" | "unavailable" | "timeout" | "unsupported" | "insecure" | "mock";

/** What to tell the user when the phone can't give a location. */
export function geoErrorMessage(kind: GeoErrorKind, isIos: boolean, inApp = false): string {
  switch (kind) {
    case "denied":
      if (inApp) return "Location is blocked. Open Settings → Apps → Venxr People → Permissions → Location, allow it, then try again.";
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
    case "mock":
      return "Your phone is reporting a fake location. Turn off any fake-GPS app (Settings → Developer options → Select mock location app → None) and try again.";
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
