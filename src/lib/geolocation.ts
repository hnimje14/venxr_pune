"use client";

import { BEST_FIX_WINDOW_MS, betterFix, fixDone, type GeoErrorKind } from "./geo";
import { isNativeApp, watchNativeLocation } from "./native-location";

export type Position = { lat: number; lng: number; accuracy: number };

export class GeoError extends Error {
  constructor(public kind: GeoErrorKind) {
    super(kind);
  }
}

export const isIos = () => typeof navigator !== "undefined" && /iPad|iPhone|iPod/.test(navigator.userAgent);

/** One high-accuracy reading, taken only when the user taps (no background tracking). */
export function getPosition(timeoutMs = 15000): Promise<Position> {
  return new Promise((resolve, reject) => {
    if (typeof window !== "undefined" && !window.isSecureContext) return reject(new GeoError("insecure"));
    if (!("geolocation" in navigator)) return reject(new GeoError("unsupported"));
    navigator.geolocation.getCurrentPosition(
      (p) => resolve({ lat: p.coords.latitude, lng: p.coords.longitude, accuracy: p.coords.accuracy }),
      (e) => reject(new GeoError(e.code === e.PERMISSION_DENIED ? "denied" : e.code === e.TIMEOUT ? "timeout" : "unavailable")),
      { enableHighAccuracy: true, timeout: timeoutMs, maximumAge: 0 },
    );
  });
}

/**
 * For check-in: watches GPS for up to `windowMs` and resolves with the most accurate
 * reading, stopping early once one is within GOOD_FIX_M. A phone's first fix is often
 * 50–100 m out and tightens within seconds. `onProgress` gets each new best accuracy.
 * In the Android app the readings come from the app, which also says when they are faked:
 * any faked reading refuses the check-in ("mock").
 */
export function getBestPosition(onProgress?: (accuracy: number) => void, windowMs = BEST_FIX_WINDOW_MS): Promise<Position> {
  return new Promise((resolve, reject) => {
    const native = isNativeApp();
    if (!native && typeof window !== "undefined" && !window.isSecureContext) return reject(new GeoError("insecure"));
    if (!native && !("geolocation" in navigator)) return reject(new GeoError("unsupported"));
    const started = Date.now();
    let best: Position | null = null;
    let done = false;
    let stop: (() => void) | null = null;
    const finish = (err?: GeoError) => {
      if (done) return;
      done = true;
      stop?.();
      clearTimeout(timer);
      if (best && !err) resolve(best);
      else reject(err ?? new GeoError("timeout"));
    };
    const timer = setTimeout(() => finish(), windowMs);
    const onFix = (next: Position & { simulated?: boolean }) => {
      if (next.simulated) return finish(new GeoError("mock"));
      const prev = best;
      best = betterFix(best, { lat: next.lat, lng: next.lng, accuracy: next.accuracy });
      if (best !== prev) onProgress?.(Math.round(best.accuracy));
      if (fixDone(best, Date.now() - started, windowMs)) finish();
    };

    if (native) {
      watchNativeLocation(onFix, (code) => code === "NOT_AUTHORIZED" && finish(new GeoError("denied"))).then(
        (s) => (done ? s() : (stop = s)),
        () => finish(new GeoError("unavailable")),
      );
      return;
    }
    const watchId = navigator.geolocation.watchPosition(
      (p) => onFix({ lat: p.coords.latitude, lng: p.coords.longitude, accuracy: p.coords.accuracy }),
      (e) => {
        // Permission denied ends at once; a passing error just waits for the next reading.
        if (e.code === e.PERMISSION_DENIED) finish(new GeoError("denied"));
      },
      { enableHighAccuracy: true, maximumAge: 0, timeout: windowMs },
    );
    stop = () => navigator.geolocation.clearWatch(watchId);
    if (done) stop(); // finished before the id was known
  });
}
