import "server-only";
import { cycleLabel, inCycle, type FyHalf } from "./appraisal";
import type { ExpenseCategory, ExpenseStatus } from "./expenses";
import { meetingDay } from "./meetings";
import { istDate } from "./format";
import { getHolidays } from "./holidays-server";
import type { GrowthCounts, PendingCounts } from "./pending";
import type { Half, RequestStatus } from "./requests";
import type { RequestRow } from "./requests-server";
import { createClient } from "./supabase/server";

export type BalanceSummary = { typeId: string; name: string; available: number };
export type LeaveDay = { status: Extract<RequestStatus, "approved" | "pending">; half: Half };

export type CalendarRequestItem = {
  id: string;
  kind: "leave" | "wfh";
  status: Extract<RequestStatus, "approved" | "pending">;
  half: Half;
  label: string;
};

export type CalendarSessionItem = {
  id: string;
  mode: "office" | "wfh";
  status: string;
  minutes: number;
  checkInAt: string;
  checkOutAt: string | null;
  officeName: string | null;
};

export type CalendarExpenseItem = {
  id: string;
  category: ExpenseCategory;
  amount: number;
  description: string;
  status: ExpenseStatus;
};

export type CalendarFixItem = { id: string; status: RequestStatus; byHr: boolean };

export type CalendarDayDetail = {
  requests: CalendarRequestItem[];
  /** Regularisation requests for this day (the employee's own, or HR's correction). */
  fixes: CalendarFixItem[];
  sessions: CalendarSessionItem[];
  totalMinutes: number;
  expenses: CalendarExpenseItem[];
  birthdays: { id: string; name: string }[];
  /** Appraisal review windows covering this day (everyone in the cycle sees them). */
  appraisals: CalendarAppraisalItem[];
  /** Accepted 1:1s on this day, mine only. */
  meetings: CalendarMeetingItem[];
  /** Company holiday name, if this day is one (0028). */
  holiday: string | null;
};

export type CalendarAppraisalItem = { id: string; label: string; from: string; to: string };
export type CalendarMeetingItem = { id: string; startsAt: string; minutes: number; withName: string; agenda: string | null; link: string | null };

type BalanceRow = {
  leave_type_id: string;
  remaining: number;
  leave_types: { name: string; active: boolean } | { name: string; active: boolean }[] | null;
};

/** Days left per active leave type this year, minus days held by pending requests (as the Leave page shows). */
export async function getLeaveSummary(employeeId: string, year: number, myLeave: RequestRow[]): Promise<BalanceSummary[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("leave_balances")
    .select("leave_type_id,remaining,leave_types(name,active)")
    .eq("employee_id", employeeId)
    .eq("year", year)
    .returns<BalanceRow[]>();

  return (data ?? [])
    .map((b) => ({ ...b, type: Array.isArray(b.leave_types) ? b.leave_types[0] : b.leave_types }))
    .filter((b) => b.type?.active)
    .map((b) => {
      const pending = myLeave
        .filter((r) => r.status === "pending" && r.leave_type?.name === b.type!.name && r.start_date.startsWith(String(year)))
        .reduce((sum, r) => sum + Number(r.days), 0);
      return { typeId: b.leave_type_id, name: b.type!.name, available: Math.max(Number(b.remaining) - pending, 0) };
    })
    .sort((a, b) => a.name.localeCompare(b.name));
}

/** My approved and pending leave days between two dates (RLS: own rows). Approved wins over pending. */
export async function getMyLeaveDays(employeeId: string, from: string, to: string): Promise<Map<string, LeaveDay>> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("request_days")
    .select("day,half,requests!inner(kind,status,requester_id)")
    .eq("requests.requester_id", employeeId)
    .eq("requests.kind", "leave")
    .in("requests.status", ["approved", "pending"])
    .gte("day", from)
    .lte("day", to)
    .returns<{ day: string; half: Half; requests: { status: "approved" | "pending" } | { status: "approved" | "pending" }[] }[]>();

  const days = new Map<string, LeaveDay>();
  for (const row of data ?? []) {
    const status = (Array.isArray(row.requests) ? row.requests[0] : row.requests)?.status;
    if (!status) continue;
    if (days.get(row.day)?.status === "approved") continue;
    days.set(row.day, { status, half: row.half });
  }
  return days;
}

/** Per-day attendance sessions, leave, WFH, and expenses for the visible month (plain serializable map). */
export async function getMonthCalendarDetails(
  employeeId: string,
  from: string,
  to: string,
  opts: { attendance: boolean; leave: boolean; wfh: boolean; expenses: boolean },
): Promise<Record<string, CalendarDayDetail>> {
  const supabase = await createClient();
  const kinds: ("leave" | "wfh")[] = [opts.leave && "leave", opts.wfh && "wfh"].filter(Boolean) as ("leave" | "wfh")[];

  type ReqDayRow = {
    day: string;
    half: Half;
    requests:
      | { id: string; kind: "leave" | "wfh"; status: "approved" | "pending"; leave_types: { name: string } | { name: string }[] | null }
      | { id: string; kind: "leave" | "wfh"; status: "approved" | "pending"; leave_types: { name: string } | { name: string }[] | null }[];
  };
  type SessionRow = {
    id: string;
    work_date: string;
    mode: "office" | "wfh";
    status: string;
    minutes: number;
    check_in_at: string;
    check_out_at: string | null;
    offices: { name: string } | { name: string }[] | null;
  };
  type ClaimRow = {
    id: string;
    category: ExpenseCategory;
    amount: number;
    expense_date: string;
    description: string;
    status: ExpenseStatus;
  };
  type BirthdayRow = { id: string; full_name: string; date_of_birth: string };
  type FixRow = { id: string; start_date: string; status: RequestStatus; requester_id: string; created_by: string | null };
  type CycleRow = { id: string; fy_start: number; half: FyHalf; review_from: string; review_to: string; departments: string[] | null };
  type PersonRow = { role: string; joining_date: string | null; department: string | null };
  type Who = { full_name: string } | { full_name: string }[] | null;
  type MeetingRow = { id: string; organiser_id: string; starts_at: string; minutes: number; agenda: string | null; meeting_link: string | null; organiser: Who; attendee: Who };

  const [reqRes, attRes, expRes, bdayRes, fixRes, cycleRes, meetingRes, holidays, personRes] = await Promise.all([
    kinds.length > 0
      ? supabase
          .from("request_days")
          .select("day,half,requests!inner(id,kind,status,requester_id,leave_types(name))")
          .eq("requests.requester_id", employeeId)
          .in("requests.kind", kinds)
          .in("requests.status", ["approved", "pending"])
          .gte("day", from)
          .lte("day", to)
          .returns<ReqDayRow[]>()
      : Promise.resolve({ data: [] as ReqDayRow[] }),
    opts.attendance
      ? supabase
          .from("attendance_sessions")
          .select("id,work_date,mode,status,minutes,check_in_at,check_out_at,offices(name)")
          .eq("employee_id", employeeId)
          .gte("work_date", from)
          .lte("work_date", to)
          .order("check_in_at", { ascending: true })
          .returns<SessionRow[]>()
      : Promise.resolve({ data: [] as SessionRow[] }),
    opts.expenses
      ? supabase
          .from("expense_claims")
          .select("id,category,amount,expense_date,description,status")
          .eq("employee_id", employeeId)
          .gte("expense_date", from)
          .lte("expense_date", to)
          .order("created_at", { ascending: true })
          .returns<ClaimRow[]>()
      : Promise.resolve({ data: [] as ClaimRow[] }),
    supabase
      .from("employees")
      .select("id,full_name,date_of_birth")
      .eq("active", true)
      .not("date_of_birth", "is", null)
      .returns<BirthdayRow[]>(),
    opts.attendance
      ? supabase
          .from("requests")
          .select("id,start_date,status,requester_id,created_by")
          .eq("requester_id", employeeId)
          .eq("kind", "regularisation")
          .in("status", ["pending", "approved", "rejected"])
          .gte("start_date", from)
          .lte("start_date", to)
          .order("created_at", { ascending: true })
          .returns<FixRow[]>()
      : Promise.resolve({ data: [] as FixRow[] }),
    supabase
      .from("appraisal_cycles")
      .select("id,fy_start,half,review_from,review_to,departments")
      .lte("review_from", to)
      .gte("review_to", from)
      .returns<CycleRow[]>(),
    // RLS returns only 1:1s I'm part of.
    supabase
      .from("one_on_ones")
      .select("id,organiser_id,starts_at,minutes,agenda,meeting_link,organiser:employees!one_on_ones_organiser_id_fkey(full_name),attendee:employees!one_on_ones_attendee_id_fkey(full_name)")
      .eq("status", "accepted")
      .gte("starts_at", `${from}T00:00:00+05:30`)
      .lte("starts_at", `${to}T23:59:59+05:30`)
      .order("starts_at")
      .returns<MeetingRow[]>(),
    getHolidays(from, to),
    supabase.from("employees").select("role,joining_date,department").eq("id", employeeId).maybeSingle<PersonRow>(),
  ]);
  const person = personRes.data;
  // HR sees every review window (they run them); everyone else sees the cycles they take part in.
  const seesCycle = (c: CycleRow) => person !== null && (["admin", "hr_exec", "super_admin"].includes(person.role) || inCycle(c, person));

  const byDay: Record<string, CalendarDayDetail> = {};
  const ensure = (day: string): CalendarDayDetail =>
    (byDay[day] ??= { requests: [], fixes: [], sessions: [], totalMinutes: 0, expenses: [], birthdays: [], appraisals: [], meetings: [], holiday: null });

  for (const row of reqRes.data ?? []) {
    const req = Array.isArray(row.requests) ? row.requests[0] : row.requests;
    if (!req) continue;
    const lt = Array.isArray(req.leave_types) ? req.leave_types[0] : req.leave_types;
    const label = req.kind === "wfh" ? "Work from home" : `${lt?.name ?? "Leave"} leave`;
    ensure(row.day).requests.push({
      id: req.id,
      kind: req.kind,
      status: req.status,
      half: row.half,
      label,
    });
  }

  for (const s of attRes.data ?? []) {
    const office = Array.isArray(s.offices) ? s.offices[0] : s.offices;
    const entry = ensure(s.work_date);
    entry.sessions.push({
      id: s.id,
      mode: s.mode,
      status: s.status,
      minutes: s.minutes,
      checkInAt: s.check_in_at,
      checkOutAt: s.check_out_at,
      officeName: office?.name ?? null,
    });
    if (s.status === "closed" || s.status === "regularised") {
      entry.totalMinutes += s.minutes;
    } else if (s.status === "open") {
      entry.totalMinutes += Math.max(0, Math.floor((Date.now() - Date.parse(s.check_in_at)) / 60000));
    }
  }

  for (const c of expRes.data ?? []) {
    ensure(c.expense_date).expenses.push({
      id: c.id,
      category: c.category,
      amount: Number(c.amount),
      description: c.description,
      status: c.status,
    });
  }

  for (const f of fixRes.data ?? []) {
    ensure(f.start_date).fixes.push({ id: f.id, status: f.status, byHr: f.created_by !== null && f.created_by !== f.requester_id });
  }

  // Match active teammates' birthdays falling within the visible [from, to] month window (by MM-DD).
  const monthPrefix = from.slice(0, 7);
  for (const b of bdayRes.data ?? []) {
    const mmdd = b.date_of_birth.slice(5, 10);
    const dayKey = `${monthPrefix}-${mmdd.slice(3, 5)}`;
    if (b.date_of_birth.slice(5, 7) === from.slice(5, 7) && dayKey >= from && dayKey <= to) {
      ensure(dayKey).birthdays.push({ id: b.id, name: b.full_name });
    }
  }

  for (const c of (cycleRes.data ?? []).filter(seesCycle)) {
    const item = { id: c.id, label: cycleLabel(c.fy_start, c.half), from: c.review_from, to: c.review_to };
    for (let d = new Date(`${c.review_from > from ? c.review_from : from}T00:00:00Z`); ; d.setUTCDate(d.getUTCDate() + 1)) {
      const key = d.toISOString().slice(0, 10);
      if (key > to || key > c.review_to) break;
      ensure(key).appraisals.push(item);
    }
  }

  for (const m of meetingRes.data ?? []) {
    const other = m.organiser_id === employeeId ? m.attendee : m.organiser;
    const name = (Array.isArray(other) ? other[0] : other)?.full_name ?? "a colleague";
    ensure(meetingDay(m.starts_at)).meetings.push({ id: m.id, startsAt: m.starts_at, minutes: m.minutes, withName: name, agenda: m.agenda, link: m.meeting_link });
  }

  for (const h of holidays) ensure(h.day).holiday = h.name;

  return byDay;
}

export type PendingSummary = {
  /** Requests and claims waiting for this person's decision (null when they never approve). */
  waiting: PendingCounts | null;
  /** HR only: approved claims waiting to be paid. */
  toPay: number;
  /** HR only: leave, WFH and fix requests still with someone else (a manager), which HR can step in on. */
  withOthers: number;
  /** 1:1 invites waiting for my answer, my self-review if a cycle is open, and reports' reviews I owe. */
  growth: GrowthCounts;
  /** This person's own requests and claims still waiting (null for the super-admin account). */
  mine: (PendingCounts & { awaitingPayment: number }) | null;
};

const emptyCounts = (): PendingCounts => ({ leave: 0, wfh: 0, regularisation: 0, expenses: 0 });

/** Everything pending for the Home banner, split into "waiting for you" and "your requests". */
export async function getPendingSummary(
  employeeId: string,
  opts: { approves: boolean; paysClaims: boolean; makesRequests: boolean; requests: boolean; expenses: boolean },
): Promise<PendingSummary> {
  const supabase = await createClient();
  const none = Promise.resolve({ data: null as unknown[] | null, count: 0 as number | null });
  const [inbox, claimInbox, toPay, myReqs, myClaims, allInbox] = await Promise.all([
    opts.approves && opts.requests ? supabase.rpc("approval_inbox", { p_scope: "mine" }) : none,
    opts.approves && opts.expenses ? supabase.rpc("expense_inbox") : none,
    opts.paysClaims && opts.expenses
      ? supabase.from("expense_claims").select("id", { count: "exact", head: true }).eq("status", "approved")
      : none,
    opts.makesRequests
      ? supabase.from("requests").select("kind").eq("requester_id", employeeId).eq("status", "pending")
      : none,
    opts.makesRequests && opts.expenses
      ? supabase.from("expense_claims").select("status").eq("employee_id", employeeId).in("status", ["submitted", "approved"])
      : none,
    opts.paysClaims && opts.requests ? supabase.rpc("approval_inbox", { p_scope: "all" }) : none,
  ]);

  let waiting: PendingCounts | null = null;
  if (opts.approves) {
    waiting = emptyCounts();
    for (const r of (inbox.data ?? []) as { kind: "leave" | "wfh" | "regularisation" }[]) waiting[r.kind] += 1;
    waiting.expenses = (claimInbox.data ?? []).length;
  }

  let mine: PendingSummary["mine"] = null;
  if (opts.makesRequests) {
    mine = { ...emptyCounts(), awaitingPayment: 0 };
    for (const r of (myReqs.data ?? []) as { kind: "leave" | "wfh" | "regularisation" }[]) mine[r.kind] += 1;
    for (const c of (myClaims.data ?? []) as { status: ExpenseStatus }[]) {
      if (c.status === "submitted") mine.expenses += 1;
      else mine.awaitingPayment += 1;
    }
  }

  const withOthers = Math.max(0, (allInbox.data ?? []).length - (inbox.data ?? []).length);
  return { waiting, toPay: toPay.count ?? 0, withOthers, mine, growth: await getGrowthCounts(employeeId, opts.makesRequests) };
}

/** 1:1 invites to answer and appraisal reviews due in an open cycle (decision-log #27, #28). */
async function getGrowthCounts(employeeId: string, participant: boolean): Promise<GrowthCounts> {
  const supabase = await createClient();
  const today = istDate();
  const [{ count: invites }, { data: open }, { data: person }] = await Promise.all([
    supabase
      .from("one_on_ones")
      .select("id", { count: "exact", head: true })
      .eq("attendee_id", employeeId)
      .eq("status", "proposed")
      .gt("starts_at", new Date().toISOString()),
    supabase
      .from("appraisal_cycles")
      .select("id,fy_start,half,departments")
      .eq("status", "scheduled")
      .lte("review_from", today)
      .gte("review_to", today),
    supabase.from("employees").select("role,joining_date,department").eq("id", employeeId).maybeSingle<{ role: string; joining_date: string | null; department: string | null }>(),
  ]);
  let selfReview = 0;
  let teamReviews = 0;
  for (const c of (open ?? []) as { id: string; fy_start: number; half: FyHalf; departments: string[] | null }[]) {
    // Only cycles I take part in ask for my self-review (HR may have picked some departments).
    const mineDue = participant && person !== null && inCycle(c, person);
    const [{ data: mine }, { data: team }] = await Promise.all([
      mineDue ? supabase.rpc("appraisal_for", { p_cycle: c.id, p_employee: employeeId }) : Promise.resolve({ data: null }),
      supabase.rpc("appraisal_team", { p_cycle: c.id }),
    ]);
    if (mineDue && !((mine ?? []) as { self_submitted_at: string | null }[])[0]?.self_submitted_at) selfReview += 1;
    teamReviews += ((team ?? []) as { is_direct: boolean; self_submitted: boolean; manager_submitted: boolean }[]).filter(
      (t) => t.is_direct && t.self_submitted && !t.manager_submitted,
    ).length;
  }
  return { invites: invites ?? 0, selfReview, teamReviews };
}
