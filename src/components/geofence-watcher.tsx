"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { autoCheckoutDue, outsideAllOffices, type OfficeArea } from "@/lib/geo";
import { isNativeApp, nativeRpc, watchNativeLocation } from "@/lib/native-location";
import { createClient } from "@/lib/supabase/client";

const key = (sessionId: string) => `venxr-outside-since:${sessionId}`;
const read = (sessionId: string): number | null => {
  try {
    const v = Number(localStorage.getItem(key(sessionId)));
    return Number.isFinite(v) && v > 0 ? v : null;
  } catch {
    return null;
  }
};
const write = (sessionId: string, value: number | null) => {
  try {
    if (value === null) localStorage.removeItem(key(sessionId));
    else localStorage.setItem(key(sessionId), String(value));
  } catch {
    // Storage blocked (private mode): the timer just restarts on the next page load.
  }
};

type Fix = { lat: number; lng: number; accuracy: number; time: number; simulated?: boolean };

/**
 * While an office session is open, watches location. About a minute after the person leaves
 * every office (rectangle or radius) it checks them out at the time they left (decision-log
 * #47). In a browser or the PWA this only runs while the app is visible, so a phone that was
 * locked checks out as soon as the app is opened again. In the Android app (#49) it keeps
 * running with the phone locked, behind a notification, and ignores faked readings.
 */
export function GeofenceWatcher({ sessionId, offices }: { sessionId: string; offices: OfficeArea[] }) {
  const router = useRouter();
  const last = useRef<{ lat: number; lng: number; accuracy: number } | null>(null);
  const busy = useRef(false);

  useEffect(() => {
    const native = isNativeApp();
    if (!native && (!("geolocation" in navigator) || !window.isSecureContext)) return;

    async function maybeCheckOut() {
      const since = read(sessionId);
      if (busy.current || !last.current || !autoCheckoutDue(since, Date.now())) return;
      busy.current = true;
      const args = {
        p_lat: last.current.lat,
        p_lng: last.current.lng,
        p_accuracy: last.current.accuracy,
        p_outside_since: new Date(since!).toISOString(),
      };
      const data = native
        ? await nativeRpc<{ code?: string }>("auto_check_out", args)
        : ((await createClient().rpc("auto_check_out", args)).data as { code?: string } | null);
      busy.current = false;
      const code = data?.code;
      if (code === "auto_closed" || code === "not_in" || code === "inside") write(sessionId, null);
      if (code === "auto_closed" || code === "not_in") router.refresh();
    }

    function onPosition(fix: Fix) {
      if (fix.simulated) return; // a faked reading can neither keep someone in nor check them out
      const pos = { lat: fix.lat, lng: fix.lng, accuracy: fix.accuracy };
      const outside = outsideAllOffices(pos, offices);
      if (outside === null) return; // too imprecise to decide either way
      last.current = pos;
      if (!outside) write(sessionId, null);
      else if (read(sessionId) === null) write(sessionId, fix.time || Date.now());
      void maybeCheckOut();
    }

    const tick = setInterval(() => void maybeCheckOut(), 15000);

    if (native) {
      let stopNative: (() => void) | null = null;
      let cancelled = false;
      watchNativeLocation(onPosition, () => {}, {
        title: "Checked in at the office",
        message: "Venxr People checks you out when you leave. This stops when you check out.",
      }).then(
        (stop) => (cancelled ? stop() : (stopNative = stop)),
        () => {},
      );
      return () => {
        cancelled = true;
        stopNative?.();
        clearInterval(tick);
      };
    }

    let watchId: number | null = null;
    function start() {
      if (watchId === null && document.visibilityState === "visible") {
        watchId = navigator.geolocation.watchPosition(
          (p) => onPosition({ lat: p.coords.latitude, lng: p.coords.longitude, accuracy: p.coords.accuracy, time: p.timestamp }),
          () => {},
          { enableHighAccuracy: true, maximumAge: 10000, timeout: 20000 },
        );
      }
    }
    function stop() {
      if (watchId !== null) navigator.geolocation.clearWatch(watchId);
      watchId = null;
    }
    const onVisibility = () => (document.visibilityState === "visible" ? start() : stop());

    start();
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      stop();
      clearInterval(tick);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [sessionId, offices, router]);

  return null;
}
