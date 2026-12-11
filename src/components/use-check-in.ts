"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { checkResultMessage, type CheckResult, type Session } from "@/lib/attendance";
import { geoErrorMessage } from "@/lib/geo";
import { GeoError, getBestPosition, getPosition, isIos } from "@/lib/geolocation";
import { isNativeApp } from "@/lib/native-location";
import { createClient } from "@/lib/supabase/client";

export type CheckFeedback = { tone: "success" | "danger"; text: string } | null;

class ServerError extends Error {}

export function useCheckInAction(sessions: Session[], consentAt: string | null, wfhToday = false) {
  const router = useRouter();
  const [now, setNow] = useState(() => new Date());
  const [busy, setBusy] = useState<"in" | "out" | null>(null);
  // Accuracy (m) of the best GPS reading so far while checking in.
  const [fix, setFix] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<CheckFeedback>(null);
  const [askConsent, setAskConsent] = useState(false);
  const [consent, setConsent] = useState(consentAt);

  const open = sessions.find((s) => s.status === "open");

  useEffect(() => {
    if (!open) return;
    const t = setInterval(() => setNow(new Date()), 20000);
    return () => clearInterval(t);
  }, [open]);

  async function run(kind: "in" | "out", consentGiven = Boolean(consent)) {
    setFeedback(null);
    if (kind === "in" && !consentGiven) return setAskConsent(true);
    setBusy(kind);
    setFix(null);
    try {
      // Check-in waits for a precise reading (the server needs ±30 m); check-out is allowed anywhere.
      const p = kind === "in" ? await getBestPosition(setFix) : await getPosition();
      const { data, error } = await createClient().rpc(kind === "in" ? "check_in" : "check_out", {
        p_lat: p.lat,
        p_lng: p.lng,
        p_accuracy: p.accuracy,
      });
      if (error) {
        throw new ServerError(
          error.code === "PGRST202"
            ? "Check-in isn't set up on the server yet. Tell your admin (database update pending)."
            : error.message,
        );
      }
      const result = data as CheckResult;
      setFeedback({ tone: result.ok ? "success" : "danger", text: checkResultMessage(result) });
      if (result.ok) {
        setNow(new Date());
        router.refresh();
      }
    } catch (err) {
      setFeedback({
        tone: "danger",
        text:
          err instanceof GeoError
            ? geoErrorMessage(err.kind, isIos(), isNativeApp())
            : err instanceof ServerError
              ? err.message
              : "Couldn't reach the server. Check your connection and try again.",
      });
    } finally {
      setBusy(null);
      setFix(null);
    }
  }

  const status = open
    ? {
        label: open.mode === "wfh" ? "Working from home" : `Inside ${open.office_name ?? "office"}`,
        pinClass: "text-emerald",
      }
    : sessions.some((s) => s.status === "closed")
      ? { label: "Checked out", pinClass: "text-sky" }
      : wfhToday
        ? { label: "WFH approved today", pinClass: "text-lilac" }
        : { label: "Not checked in", pinClass: "text-amber" };

  return {
    now,
    open,
    busy,
    fix,
    feedback,
    askConsent,
    setAskConsent,
    setConsent,
    status,
    run,
  };
}
