"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { autoCheckoutDue, minutesLeft, OUTSIDE_REMINDER_MS, outsideAllOffices, type OfficeArea } from "@/lib/geo";
import { allowNotifications, isNativeApp, nativeRpc, notifyNow, watchNativeLocation } from "@/lib/native-location";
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

const REMINDER_ID = 4201;

/**
 * While an office session is open, watches location. Once the person leaves every office it
 * reminds them each minute to come back (and HR is told), and after 2 minutes checks them
 * out at the time they left; check-in then stays blocked for the day (decision-log #51). In a browser or the PWA this only runs while the app is visible, so a phone that was
 * locked checks out as soon as the app is opened again. In the Android app (#49) it keeps
 * running with the phone locked, behind a notification, and ignores faked readings.
 */
export function GeofenceWatcher({ sessionId, offices }: { sessionId: string; offices: OfficeArea[] }) {
  const router = useRouter();
  const last = useRef<{ lat: number; lng: number; accuracy: number } | null>(null);
  const busy = useRef(false);
  const lastReminder = useRef(0);

  useEffect(() => {
    const native = isNativeApp();
    if (!native && (!("geolocation" in navigator) || !window.isSecureContext)) return;

    const call = async (fn: string, args: Record<string, unknown>) =>
      native
        ? await nativeRpc<{ code?: string }>(fn, args)
        : ((await createClient().rpc(fn, args)).data as { code?: string } | null);

    async function maybeCheckOut() {
      const since = read(sessionId);
      if (busy.current || !last.current || since === null) return;
      const args = {
        p_lat: last.current.lat,
        p_lng: last.current.lng,
        p_accuracy: last.current.accuracy,
        p_outside_since: new Date(since).toISOString(),
      };
      busy.current = true;
      try {
        if (!autoCheckoutDue(since, Date.now())) {
          // Still within the 2 minutes: remind once a minute.
          if (Date.now() - lastReminder.current < OUTSIDE_REMINDER_MS) return;
          lastReminder.current = Date.now();
          const left = minutesLeft(since, Date.now());
          if (native) {
            void notifyNow(
              REMINDER_ID,
              "Come back to the office",
              left > 0 ? `You'll be checked out for the day in ${left} min unless you return.` : "You'll be checked out for the day now unless you return.",
            );
          }
          const code = (await call("report_outside", args))?.code;
          if (code === "inside" || code === "not_in") write(sessionId, null);
          return;
        }
        const code = (await call("auto_check_out", args))?.code;
        if (code === "auto_closed" || code === "not_in" || code === "inside") write(sessionId, null);
        if (code === "auto_closed" && native) {
          void notifyNow(REMINDER_ID, "Checked out", "You were away from the office for over 2 minutes. Ask HR to allow check-in again today.");
        }
        if (code === "auto_closed" || code === "not_in") router.refresh();
      } finally {
        busy.current = false;
      }
    }

    function onPosition(fix: Fix) {
      if (fix.simulated) return; // a faked reading can neither keep someone in nor check them out
      const pos = { lat: fix.lat, lng: fix.lng, accuracy: fix.accuracy };
      const outside = outsideAllOffices(pos, offices);
      if (outside === null) return; // too imprecise to decide either way
      last.current = pos;
      if (!outside) {
        write(sessionId, null);
        lastReminder.current = 0;
      }
      else if (read(sessionId) === null) write(sessionId, fix.time || Date.now());
      void maybeCheckOut();
    }

    const tick = setInterval(() => void maybeCheckOut(), 15000);

    if (native) {
      void allowNotifications();
      let stopNative: (() => void) | null = null;
      let cancelled = false;
      watchNativeLocation(onPosition, () => {}, {
        title: "Checked in at the office",
        message: "Leave the office for over 2 minutes and you're checked out for the day.",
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
