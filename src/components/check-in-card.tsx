"use client";

import { Clock, LogOut, MapPin } from "lucide-react";
import { dayProgress, formatDuration, WORKDAY_MINUTES, workedMinutes, type Session } from "@/lib/attendance";
import { LocationConsentSheet } from "./location-consent";
import { useCheckInAction } from "./use-check-in";

export function CheckInCard({
  sessions,
  consentAt,
  wfhToday = false,
}: {
  sessions: Session[];
  consentAt: string | null;
  /** Approved WFH today: check-in works from anywhere. */
  wfhToday?: boolean;
}) {
  const { now, open, busy, fix, feedback, askConsent, setAskConsent, setConsent, status, run } = useCheckInAction(
    sessions,
    consentAt,
    wfhToday,
  );
  const total = workedMinutes(sessions, now);

  const progress = dayProgress(total);
  const left = WORKDAY_MINUTES - total;
  const outBy = open && left > 0 ? clockTime(new Date(now.getTime() + left * 60000)) : null;

  return (
    <section className="relative overflow-hidden rounded-[1.75rem] bg-[linear-gradient(135deg,#252ba3_0%,#4768de_52%,#83c2f8_100%)] p-5 text-white shadow-[0_14px_36px_-12px_rgba(5,5,69,0.28)]">
      <div className="relative flex flex-col gap-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex min-w-0 items-center gap-1.5 rounded-full bg-white/18 px-3 py-1 text-xs font-semibold text-white backdrop-blur-sm">
            <MapPin className={`size-3.5 shrink-0 ${status.pinClass}`} strokeWidth={2.2} />
            <span className="truncate">{status.label}</span>
          </span>
          <span className="text-xs font-medium text-white/90">{shortDateLabel(now)}</span>
        </div>

        <div className="flex items-center gap-4 sm:gap-5">
          <ProgressRing value={progress} />
          <div className="h-16 w-px shrink-0 bg-white/25" aria-hidden />
          <div className="min-w-0 flex-1">
            <p className="font-heading text-3xl font-bold tracking-tight text-white tabular-nums leading-none sm:text-4xl" aria-live="polite">
              {formatDuration(total)}
            </p>
            <p className="mt-1.5 text-sm text-white/90">of {formatDuration(WORKDAY_MINUTES)} working</p>
            {outBy ? (
              <p className="mt-0.5 text-xs text-white/85">Ends by {outBy}</p>
            ) : open && left <= 0 ? (
              <p className="mt-0.5 text-xs text-white/85">Full day complete</p>
            ) : open ? (
              <p className="mt-0.5 text-xs text-white/85">In since {clockTime(new Date(open.check_in_at))}</p>
            ) : null}
          </div>
        </div>

        <button
          type="button"
          onClick={() => run(open ? "out" : "in")}
          disabled={busy !== null}
          className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-white px-6 font-heading text-base font-bold text-navy shadow-md shadow-navy/15 transition-all duration-150 hover:bg-arctic active:scale-[0.985] disabled:opacity-70"
        >
          {open ? (
            <>
              <LogOut className="size-4" strokeWidth={2.2} />
              <span>{busy === "out" ? "Checking out…" : "Check Out"}</span>
            </>
          ) : (
            <>
              {busy === "in" ? <MapPin className="size-4 animate-pulse" strokeWidth={2.2} /> : <Clock className="size-4" strokeWidth={2.2} />}
              <span>{busy === "in" ? (fix === null ? "Finding your location…" : `Getting a precise fix… ±${fix} m`) : "Check In"}</span>
            </>
          )}
        </button>

        {feedback && (
          <p
            role={feedback.tone === "danger" ? "alert" : "status"}
            className={`rounded-2xl px-4 py-2.5 text-xs font-medium ${
              feedback.tone === "success" ? "bg-emerald/25 text-white" : "bg-coral/35 text-white"
            }`}
          >
            {feedback.text}
          </p>
        )}

        {wfhToday && !open && <p className="text-center text-xs text-white/90">Approved WFH today: you can check in from anywhere.</p>}
        <p className="text-center text-[11px] text-white/70">
          {open?.mode === "office"
            ? "Keep the app open: about a minute after you leave the office area, you're checked out automatically."
            : "Location is read when you tap, and while you're checked in at the office with the app open. Never while the app is closed."}
        </p>
      </div>

      {askConsent && (
        <LocationConsentSheet
          onClose={() => setAskConsent(false)}
          onAllowed={(at) => {
            setConsent(at);
            setAskConsent(false);
            void run("in", true);
          }}
        />
      )}
    </section>
  );
}

function clockTime(d: Date): string {
  return new Intl.DateTimeFormat("en-IN", { hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" }).format(d).toUpperCase();
}

function shortDateLabel(d: Date): string {
  return new Intl.DateTimeFormat("en-US", { weekday: "short", month: "short", day: "numeric", year: "numeric", timeZone: "Asia/Kolkata" }).format(d);
}

/** Crisp white circular workday progress ring. */
function ProgressRing({ value }: { value: number }) {
  const r = 44;
  const c = 2 * Math.PI * r;
  const pct = Math.round(value * 100);
  return (
    <div className="relative size-24 shrink-0 sm:size-28" role="img" aria-label={`${pct}% of the working day`}>
      <svg viewBox="0 0 112 112" className="size-full -rotate-90">
        <circle cx="56" cy="56" r={r} fill="none" stroke="currentColor" strokeWidth="11" className="text-white/25" />
        <circle
          cx="56"
          cy="56"
          r={r}
          fill="none"
          stroke="currentColor"
          strokeWidth="11"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - value)}
          className="text-white transition-[stroke-dashoffset] duration-700 ease-out"
        />
      </svg>
      <span className="absolute inset-0 flex flex-col items-center justify-center leading-tight">
        <span className="font-heading text-xl font-bold text-white tabular-nums sm:text-2xl">{pct}%</span>
        <span className="text-[11px] font-medium text-white/85">of day</span>
      </span>
    </div>
  );
}
