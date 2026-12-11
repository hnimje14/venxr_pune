// What a notification says and where it opens. Shared by the Notifications list, the
// pop-up (Web Push) and /n/[id], which a tapped pop-up opens (decision-log #30).
import { cycleLabel, type FyHalf } from "./appraisal";
import { meetingWhen } from "./meetings";
import { notificationText, type Half, type RequestKind } from "./requests";

export type NotificationDetail = {
  id: string;
  kind: string;
  actor_id: string | null;
  actor_name: string | null;
  request_id: string | null;
  request_kind: RequestKind | null;
  leave_type: string | null;
  start_date: string | null;
  end_date: string | null;
  half: Half;
  expense_id: string | null;
  expense_amount?: number | null;
  badge_award_id: string | null;
  badge_name?: string | null;
  event_date?: string | null;
  detail: string | null;
  question_body?: string | null;
  appraisal_cycle_id?: string | null;
  cycle_fy?: number | null;
  cycle_half?: FyHalf | null;
  cycle_from?: string | null;
  cycle_to?: string | null;
  meeting_id?: string | null;
  meeting_starts_at?: string | null;
  meeting_minutes?: number | null;
};

const shortDate = (day: string) =>
  new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(`${day}T00:00:00Z`));

/** The sentence shown in the list and in the pop-up. `viewerId` personalises birthdays. */
export function notificationMessage(n: NotificationDetail, viewerId?: string): string {
  const who = n.actor_name ?? "Someone";
  const cycle = n.cycle_fy && n.cycle_half ? cycleLabel(n.cycle_fy, n.cycle_half) : "the appraisal";
  const window = n.cycle_from && n.cycle_to ? `${shortDate(n.cycle_from)} – ${shortDate(n.cycle_to)}` : "";
  const when = n.meeting_starts_at && n.meeting_minutes ? meetingWhen(n.meeting_starts_at, n.meeting_minutes) : "";
  switch (n.kind) {
    case "appraisal_scheduled":
      return `Appraisal ${cycle}: reviews run ${window}`;
    case "appraisal_self_submitted":
      return `${who} sent their self-review for ${cycle}. Your review is next`;
    case "appraisal_manager_submitted":
      return `${who} finished your ${cycle} review. You'll see it when HR closes the cycle`;
    case "appraisal_closed":
      return `Appraisal ${cycle} is closed. Your result is ready`;
    case "meeting_proposed":
      return `${who} asked for a 1:1 on ${when}`;
    case "meeting_accepted":
      return `${who} accepted your 1:1 on ${when}`;
    case "meeting_declined":
      return `${who} declined your 1:1 on ${when}`;
    case "meeting_cancelled":
      return `${who} cancelled the 1:1 on ${when}`;
    case "left_office_reminder":
      return n.detail === "0"
        ? "You've left the office. Come back now or you'll be checked out for the day"
        : `You've left the office. Come back within ${n.detail ?? 2} min or you'll be checked out for the day`;
    case "left_office_alert":
      return `${who} left the office${n.detail ? ` at ${n.detail}` : ""}`;
    case "left_office_checked_out":
      return viewerId && n.actor_id === viewerId
        ? `You were away from the office for over 2 minutes and were checked out${n.detail ? ` at ${n.detail}` : ""}. Ask HR to allow check-in again today`
        : `${who} was checked out${n.detail ? ` at ${n.detail}` : ""} after leaving the office. Tap to allow check-in again`;
    default:
      return notificationText({ ...n, viewer_id: viewerId });
  }
}

/** The page that shows the notification's detail. */
export function notificationLink(n: Pick<NotificationDetail, "kind" | "actor_id" | "detail" | "badge_award_id" | "expense_id" | "request_id" | "appraisal_cycle_id" | "meeting_id">): string {
  if (n.kind === "birthday_today") return n.actor_id ? `/people/${n.actor_id}` : "/people";
  if (n.kind === "payslip_published" || n.kind === "salary_window_open") return "/me";
  if (n.kind === "missed_punch_reminder") return n.detail ? `/attendance?fix=${n.detail}#fix` : "/attendance#fix";
  if (n.kind === "left_office_checked_out" && n.actor_id) return `/attendance/unlock/${n.actor_id}`;
  if (n.kind.startsWith("left_office_")) return "/attendance";
  if (n.appraisal_cycle_id) {
    const person = n.kind === "appraisal_self_submitted" && n.actor_id ? `&person=${n.actor_id}` : "";
    return `/appraisal?cycle=${n.appraisal_cycle_id}${person}`;
  }
  if (n.meeting_id) return `/meetings#m-${n.meeting_id}`;
  if (n.badge_award_id) return "/badges";
  if (n.expense_id) return `/expenses/${n.expense_id}`;
  if (n.request_id) return `/requests/${n.request_id}`;
  return "/notifications";
}

export type NotificationCategory = "requests" | "team" | "payroll" | "expenses" | "growth";

export function notificationCategory(kind: string): NotificationCategory {
  if (kind === "birthday_today" || kind.startsWith("badge_")) return "team";
  if (kind === "payslip_published" || kind === "salary_window_open" || kind === "missed_punch_reminder" || kind === "attendance_corrected") return "payroll";
  if (kind.startsWith("left_office_")) return "payroll";
  if (kind.startsWith("expense_")) return "expenses";
  if (kind.startsWith("appraisal_") || kind.startsWith("meeting_")) return "growth";
  return "requests";
}
