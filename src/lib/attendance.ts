import { formatDate, istDate } from "./format";
import { CHECKIN_MAX_ACCURACY_M, formatDistance } from "./geo";
import { monthName } from "./requests";

export type AttendanceStatus = "open" | "closed" | "missed_punch" | "regularised";

/** How many days back a day can be regularised (mirrors public.reg_window_days()). */
export const REG_WINDOW_DAYS = 14;

/** The past days that can be regularised, newest first, each labelled with what was recorded. */
export function fixableDays(history: Session[], now: Date = new Date()): { date: string; label: string }[] {
  return Array.from({ length: REG_WINDOW_DAYS }, (_, i) => istDate(new Date(now.getTime() - (i + 1) * 86400000))).map((date) => {
    const sessions = history.filter((s) => s.work_date === date);
    const note = sessions.some((s) => s.status === "missed_punch")
      ? "missed punch"
      : sessions.length === 0
        ? "no check-in"
        : `${formatHm(sessions.reduce((t, s) => t + s.minutes, 0))} recorded`;
    return { date, label: `${formatDate(`${date}T00:00:00+05:30`, { weekday: "short", day: "numeric", month: "short" })} · ${note}` };
  });
}

/**
 * Why a new regularisation for `day` would hit the monthly cap, or null (mirrors
 * submit_regularisation). `used` = own pending + approved requests per "YYYY-MM".
 */
export function regularisationLimitProblem(cap: number | null, used: Record<string, number>, day: string): string | null {
  if (cap === null || !day) return null;
  const month = day.slice(0, 7);
  if ((used[month] ?? 0) < cap) return null;
  return `You've used all ${cap} ${cap === 1 ? "regularisation" : "regularisations"} for ${monthName(month)}. Ask HR if this day still needs fixing.`;
}

export type Session = {
  id: string;
  work_date: string;
  mode: "office" | "wfh";
  check_in_at: string;
  check_out_at: string | null;
  status: AttendanceStatus;
  minutes: number;
  office_name?: string | null;
  auto_checked_out?: boolean;
};

export type CheckResult = {
  ok: boolean;
  code: string;
  message?: string;
  office_name?: string;
  distance_m?: number;
  accuracy_m?: number;
  max_accuracy_m?: number;
  minutes?: number;
  today_minutes?: number;
};

/** Minutes worked: closed sessions plus the running one (missed punches count 0). */
export function workedMinutes(sessions: Session[], now: Date = new Date()): number {
  return sessions.reduce((total, s) => {
    if (s.status === "open") return total + Math.max(0, Math.floor((now.getTime() - Date.parse(s.check_in_at)) / 60000));
    if (s.status === "closed" || s.status === "regularised") return total + s.minutes;
    return total;
  }, 0);
}

/** 125 → "2:05" (hours:minutes, as the brief asks). */
export function formatHm(minutes: number): string {
  const m = Math.max(0, Math.floor(minutes));
  return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, "0")}`;
}

/** A full working day, for the progress ring and "Out by" time on the check-in card. */
export const WORKDAY_MINUTES = 9 * 60;
export const WEEKLY_TARGET_MINUTES = 45 * 60;

export type AttendanceSummary = {
  todayMinutes: number;
  weekMinutes: number;
  weekTargetMinutes: number;
  presentDays: number;
  wfhDays: number;
  missedCount: number;
  onTimePct: number | null;
};

/** Start of the ISO week (Monday YYYY-MM-DD) for an IST date string. */
export function weekStartIst(todayYmd: string): string {
  const [y, m, d] = todayYmd.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  const dow = (dt.getUTCDay() + 6) % 7; // Mon = 0 .. Sun = 6
  dt.setUTCDate(dt.getUTCDate() - dow);
  return dt.toISOString().slice(0, 10);
}

function istMinutesOfDay(iso: string): number {
  const hhmm = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kolkata",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(new Date(iso));
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
}

/** Period stats (weekly hours bar + monthly Present / WFH / On-time % / Missed) for Option 1 Attendance Summary card. */
export function summarizeAttendance(sessions: Session[], todayYmd: string, now: Date = new Date()): AttendanceSummary {
  const todayList = sessions.filter((s) => s.work_date === todayYmd || s.status === "open");
  const todayMinutes = workedMinutes(todayList, now);

  const weekStart = weekStartIst(todayYmd);
  const weekSessions = sessions.filter((s) => s.work_date >= weekStart && s.work_date <= todayYmd);
  const weekMinutes = workedMinutes(weekSessions, now);

  const monthPrefix = todayYmd.slice(0, 7);
  const monthSessions = sessions.filter((s) => s.work_date.startsWith(monthPrefix));

  const presentSet = new Set<string>();
  const wfhSet = new Set<string>();
  const earliestCheckIn = new Map<string, number>();

  for (const s of monthSessions) {
    if (s.status === "open" || s.status === "closed" || s.status === "regularised") {
      presentSet.add(s.work_date);
      if (s.mode === "wfh") wfhSet.add(s.work_date);
      const mins = istMinutesOfDay(s.check_in_at);
      const prev = earliestCheckIn.get(s.work_date);
      if (prev === undefined || mins < prev) earliestCheckIn.set(s.work_date, mins);
    }
  }

  let onTimeDays = 0;
  for (const mins of earliestCheckIn.values()) {
    if (mins <= 10 * 60 + 30) onTimeDays += 1; // <= 10:30 AM IST
  }

  const missedCount = sessions.filter((s) => s.status === "missed_punch").length;

  return {
    todayMinutes,
    weekMinutes,
    weekTargetMinutes: WEEKLY_TARGET_MINUTES,
    presentDays: presentSet.size,
    wfhDays: wfhSet.size,
    missedCount,
    onTimePct: earliestCheckIn.size > 0 ? Math.round((onTimeDays / earliestCheckIn.size) * 100) : null,
  };
}

/** "4h 32m", "9h", "22m". */
export function formatDuration(minutes: number): string {
  const m = Math.max(0, Math.floor(minutes));
  const h = Math.floor(m / 60);
  const rest = m % 60;
  if (h === 0) return `${rest}m`;
  return rest === 0 ? `${h}h` : `${h}h ${rest}m`;
}

/** Share of the working day done, 0–1 (capped at a full day). */
export function dayProgress(minutes: number): number {
  return Math.min(Math.max(minutes, 0) / WORKDAY_MINUTES, 1);
}

/** What to tell the user after a check-in or check-out attempt. */
export function checkResultMessage(r: CheckResult): string {
  switch (r.code) {
    case "office":
      return `Checked in at ${r.office_name}.`;
    case "wfh":
      return "Checked in — working from home today.";
    case "closed":
      return `Checked out. ${formatHm(r.minutes ?? 0)} this session, ${formatHm(r.today_minutes ?? 0)} today.`;
    case "outside":
      return `You're ${formatDistance(r.distance_m ?? 0)} from ${r.office_name}. Check in when you're at the office, or request WFH.`;
    case "accuracy":
      return `Location is only accurate to ${r.accuracy_m} m (needs ${r.max_accuracy_m ?? CHECKIN_MAX_ACCURACY_M} m or better). Step near a window or outside the door and try again.`;
    default:
      return r.message ?? "Something went wrong. Try again.";
  }
}
