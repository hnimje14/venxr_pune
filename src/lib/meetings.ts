// 1:1 meetings between a manager and a direct report (decision-log #28). Times are IST.

export type MeetingStatus = "proposed" | "accepted" | "declined" | "cancelled";

export type Meeting = {
  id: string;
  organiser_id: string;
  attendee_id: string;
  starts_at: string;
  minutes: number;
  agenda: string | null;
  status: MeetingStatus;
  response_note: string | null;
  meeting_link: string | null;
};

export const MEETING_STATUS = {
  proposed: { label: "Awaiting reply", tone: "warning" },
  accepted: { label: "Accepted", tone: "success" },
  declined: { label: "Declined", tone: "danger" },
  cancelled: { label: "Cancelled", tone: "neutral" },
} as const;

export const DURATIONS = [15, 30, 45, 60, 90] as const;

const IST = "Asia/Kolkata";

/** A meeting link (e.g. Microsoft Teams) must be a full https URL; blank means none (mirrors _clean_meeting_link). */
export function parseMeetingLink(raw: string): { ok: true; link: string | null } | { ok: false; error: string } {
  const link = raw.trim();
  if (!link) return { ok: true, link: null };
  if (!/^https:\/\/\S+$/.test(link) || link.length > 500) return { ok: false, error: "Paste the full meeting link, starting with https://" };
  return { ok: true, link };
}

/** Validates the schedule form and returns the start as an IST timestamp (mirrors propose_one_on_one). */
export function parseMeeting(
  input: { date: string; time: string; minutes: string; agenda: string; link?: string },
  now = new Date(),
): { ok: true; startsAt: string; minutes: number; agenda: string | null; link: string | null } | { ok: false; error: string } {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.date) || !/^\d{2}:\d{2}$/.test(input.time)) return { ok: false, error: "Pick a date and a time." };
  const startsAt = `${input.date}T${input.time}:00+05:30`;
  const start = Date.parse(startsAt);
  if (Number.isNaN(start)) return { ok: false, error: "Pick a date and a time." };
  if (start <= now.getTime()) return { ok: false, error: "Pick a time in the future." };
  if (start > now.getTime() + 90 * 86_400_000) return { ok: false, error: "Schedule within the next 90 days." };
  const minutes = Number(input.minutes);
  if (!Number.isInteger(minutes) || minutes < 15 || minutes > 120) return { ok: false, error: "A 1:1 lasts 15 minutes to 2 hours." };
  const agenda = input.agenda.trim();
  if (agenda.length > 300) return { ok: false, error: "Keep the agenda under 300 characters." };
  const link = parseMeetingLink(input.link ?? "");
  if (!link.ok) return link;
  return { ok: true, startsAt, minutes, agenda: agenda || null, link: link.link };
}

/** "Thu 17 Dec, 10:30 am – 11:00 am". */
export function meetingWhen(startsAt: string, minutes: number): string {
  const start = new Date(startsAt);
  const end = new Date(start.getTime() + minutes * 60_000);
  const day = new Intl.DateTimeFormat("en-IN", { weekday: "short", day: "numeric", month: "short", timeZone: IST }).format(start);
  const time = (d: Date) => new Intl.DateTimeFormat("en-IN", { hour: "numeric", minute: "2-digit", timeZone: IST }).format(d);
  return `${day}, ${time(start)} – ${time(end)}`;
}

/** The IST calendar day a meeting falls on (YYYY-MM-DD). */
export function meetingDay(startsAt: string): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: IST, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(startsAt));
}

/** Who I can have a 1:1 with: my direct manager and my direct reports. */
export function oneOnOnePartners<P extends { id: string; manager_id: string | null }>(meId: string, myManagerId: string | null, people: P[]): { manager: P | null; reports: P[] } {
  return {
    manager: people.find((p) => p.id === myManagerId) ?? null,
    reports: people.filter((p) => p.manager_id === meId && p.id !== meId),
  };
}
