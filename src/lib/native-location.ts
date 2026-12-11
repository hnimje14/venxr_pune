"use client";

import { Capacitor, CapacitorHttp, registerPlugin } from "@capacitor/core";
import { LocalNotifications } from "@capacitor/local-notifications";
import type { BackgroundGeolocationPlugin, CallbackError, Location } from "@capacitor-community/background-geolocation";
import { createClient } from "./supabase/client";
import { SUPABASE_ANON_KEY, SUPABASE_URL } from "./supabase/env";

// Only does anything inside the Venxr People Android app (decision-log #49). In a browser or
// the installed PWA these calls are never reached: callers check isNativeApp() first.
const BackgroundGeolocation = registerPlugin<BackgroundGeolocationPlugin>("BackgroundGeolocation");

export type NativeFix = { lat: number; lng: number; accuracy: number; time: number; simulated: boolean };

/** True inside the Android app, false in a browser or the installed PWA. */
export const isNativeApp = () => Capacitor.isNativePlatform();

/**
 * Watches location through the app. With `background` set, readings keep coming while the
 * phone is locked, behind a notification with that text. `simulated` is true when a fake-GPS
 * app supplied the reading. Resolves with a function that stops the watch.
 */
export async function watchNativeLocation(
  onFix: (fix: NativeFix) => void,
  onError: (code: string) => void,
  background?: { title: string; message: string },
): Promise<() => void> {
  const id = await BackgroundGeolocation.addWatcher(
    {
      requestPermissions: true,
      stale: false,
      ...(background && { backgroundTitle: background.title, backgroundMessage: background.message }),
    },
    (loc?: Location, err?: CallbackError) => {
      if (err) return onError(err.code ?? "unavailable");
      if (loc) {
        onFix({
          lat: loc.latitude,
          lng: loc.longitude,
          accuracy: loc.accuracy,
          time: loc.time ?? Date.now(),
          simulated: loc.simulated,
        });
      }
    },
  );
  return () => void BackgroundGeolocation.removeWatcher({ id });
}

/**
 * Calls a database function over the phone's own network stack. Android throttles requests
 * from a backgrounded WebView after about 5 minutes, which would hold up an auto check-out
 * made with the phone locked. Returns null when signed out or on any failure.
 */
export async function nativeRpc<T>(fn: string, args: Record<string, unknown>): Promise<T | null> {
  try {
    const { data } = await createClient().auth.getSession();
    const token = data.session?.access_token;
    if (!token) return null;
    const res = await CapacitorHttp.post({
      url: `${SUPABASE_URL}/rest/v1/rpc/${fn}`,
      headers: { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      data: args,
    });
    return res.status >= 200 && res.status < 300 ? (res.data as T) : null;
  } catch {
    return null;
  }
}

/** Asks for notification permission (Android 13+), so reminders and the "checked in" notice show. */
export async function allowNotifications(): Promise<void> {
  try {
    await LocalNotifications.requestPermissions();
  } catch {
    // Older app builds without the plugin: reminders then come only as in-app notifications.
  }
}

/**
 * Shows a notification on the phone at once. Reusing an `id` replaces the earlier one, so the
 * minute-by-minute reminder updates in place instead of stacking up.
 */
export async function notifyNow(id: number, title: string, body: string): Promise<void> {
  try {
    await LocalNotifications.schedule({ notifications: [{ id, title, body }] });
  } catch {
    // Not allowed or plugin missing: the in-app notification still records it.
  }
}

