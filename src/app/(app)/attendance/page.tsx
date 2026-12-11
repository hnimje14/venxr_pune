import Link from "next/link";
import { CalendarClock, ChevronRight, ClipboardCheck, Clock } from "lucide-react";
import { AttendanceSummaryCard } from "@/components/attendance-summary-card";
import { OfficeMapManager, type OfficeLocation } from "@/components/offices/office-map-manager";
import { RequestList } from "@/components/request-list";
import { SectionHero } from "@/components/section-hero";
import { SessionDuration } from "@/components/session-duration";
import { Card, Chip, EmptyState } from "@/components/ui";
import { dayProgress, fixableDays, formatHm, REG_WINDOW_DAYS, type Session } from "@/lib/attendance";
import { getMyAttendance, getRegularisationLimit, hasWfhToday } from "@/lib/attendance-server";
import { isVisible } from "@/lib/features";
import { formatDate, formatTime, istDate } from "@/lib/format";
import { requireFeature } from "@/lib/guards";
import { unreadCount } from "@/lib/notifications-server";
import { monthName } from "@/lib/requests";
import { getMyRequests } from "@/lib/requests-server";
import { badgeAction, can, regularisesOthers } from "@/lib/roles";
import { createClient } from "@/lib/supabase/server";
import { RegulariseForm, type FixableDay } from "./regularise-form";
import { TeamSection } from "./team-section";

const STATUS: Record<Session["status"], { label: string; tone: "success" | "danger" | "warning" | "neutral" }> = {
  open: { label: "In progress", tone: "success" },
  closed: { label: "Done", tone: "neutral" },
  missed_punch: { label: "Missed punch", tone: "danger" },
  regularised: { label: "Regularised", tone: "warning" },
};

export default async function AttendancePage({
  searchParams,
}: {
  searchParams: Promise<{ fix?: string; team?: string; date?: string; month?: string }>;
}) {
  const { me, flags } = await requireFeature("attendance");
  const isSuperAdmin = can(me.role, "configureCompany");
  const regulariseOn = isVisible(flags, "regularisation", me.role) && !isSuperAdmin;
  const requestsOn = isVisible(flags, "leave", me.role) || isVisible(flags, "wfh", me.role);
  const extras = {
    team: can(me.role, "viewTeam"),
    approvals: requestsOn && can(me.role, "approveRequests"),
    admin: can(me.role, "manageEmployees"),
    badges: isVisible(flags, "badges", me.role) && badgeAction(me.role),
  };

  const isHr = can(me.role, "manageEmployees");
  const canViewTeam = can(me.role, "viewTeam");
  const canApprove = can(me.role, "approveRequests");

  const supabase = await createClient();
  const [{ today, history, all }, wfhToday, params, fixes, regLimit, unread, officesRes] = await Promise.all([
    getMyAttendance(me.id),
    isVisible(flags, "wfh", me.role) ? hasWfhToday(me.id) : Promise.resolve(false),
    searchParams,
    regulariseOn ? getMyRequests(me.id, "regularisation", 10) : Promise.resolve([]),
    regulariseOn ? getRegularisationLimit(me.id) : Promise.resolve({ cap: null, used: {} as Record<string, number> }),
    unreadCount(),
    isSuperAdmin || isHr
      ? supabase.from("offices").select("id,name,latitude,longitude,radius_m,corners").order("name").returns<OfficeLocation[]>()
      : Promise.resolve({ data: [] as OfficeLocation[] }),
  ]);
  const offices = officesRes.data ?? [];

  const byDay = new Map<string, Session[]>();
  for (const s of history) byDay.set(s.work_date, [...(byDay.get(s.work_date) ?? []), s]);

  const fixable: FixableDay[] = fixableDays(history);
  // Latest regularisation per day (fixes are newest first), so each day shows where its fix stands.
  const fixByDay = new Map<string, string>();
  for (const r of fixes) if (!fixByDay.has(r.start_date)) fixByDay.set(r.start_date, r.status);
  const thisMonth = istDate().slice(0, 7);
  const regUsed = regLimit.used[thisMonth] ?? 0;

  return (
    <div className="flex flex-col gap-5 animate-fade-up">
      <SectionHero
        eyebrow="Time & Presence"
        title="Attendance"
        subtitle="Check in at the office or on approved WFH; check out from anywhere."
        user={{ name: me.full_name, photoUrl: me.photo_url }}
        unread={unread}
        extras={extras}
        roomForOverlap
      />

      <div className="flex flex-col gap-5 lg:grid lg:grid-cols-12 lg:items-start lg:gap-6">
        <div className="flex flex-col gap-5 lg:col-span-5">
          <div className="relative z-[1] -mt-20 lg:mt-0">
            <AttendanceSummaryCard
              todaySessions={today}
              allSessions={all}
              todayYmd={istDate()}
              consentAt={me.location_consent_at}
              wfhToday={wfhToday}
            />
          </div>

          {regulariseOn && (
            <a
              href="#fix"
              className="flex items-center justify-between gap-3 rounded-2xl border border-lavender bg-white px-4 py-3.5 shadow-[0_1px_3px_rgba(5,5,69,0.04)] transition hover:border-periwinkle hover:bg-lavender/20"
            >
              <span className="flex items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber/15 text-navy">
                  <CalendarClock className="h-5 w-5" />
                </span>
                <span>
                  <span className="block text-sm font-bold text-navy">Attendance regularisation</span>
                  <span className="block text-xs text-graphite/60">Fix a missed check-in, check-out, or late mark</span>
                </span>
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-navy px-3 py-1.5 text-xs font-semibold text-white">
                Request
                <ChevronRight className="h-3.5 w-3.5" />
              </span>
            </a>
          )}

          <Card>
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-base font-bold">Today&apos;s sessions</h2>
              <span className="text-xs font-medium text-graphite/55">{today.length} {today.length === 1 ? "punch" : "punches"}</span>
            </div>
            {today.length > 0 ? (
              <SessionTimeline sessions={today} />
            ) : (
              <EmptyState icon={Clock} title="No sessions today" subtitle="Check in above to start tracking your workday." />
            )}
          </Card>
        </div>

        <div className="flex flex-col gap-5 lg:col-span-7">
          {isSuperAdmin && (
            <section id="office-locations" className="scroll-mt-24">
              <OfficeMapManager offices={offices} heading />
            </section>
          )}
          <Card>
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-base font-bold">Last 14 days</h2>
              <span className="text-xs text-graphite/55">9h target</span>
            </div>
            {byDay.size === 0 ? (
              <EmptyState icon={CalendarClock} title="No attendance history yet" subtitle="Your daily hours will appear here once you check in." />
            ) : (
              <ul className="divide-y divide-lavender/75">
                {[...byDay].map(([day, sessions]) => {
                  const minutes = sessions.reduce((t, s) => t + (s.status === "missed_punch" ? 0 : s.minutes), 0);
                  const missed = sessions.some((s) => s.status === "missed_punch");
                  const regularised = sessions.some((s) => s.status === "regularised");
                  const pct = Math.round(dayProgress(minutes) * 100);
                  return (
                    <li key={day} className="flex items-center justify-between gap-3 py-3 text-sm">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="font-medium text-graphite">
                            {formatDate(`${day}T00:00:00+05:30`, { weekday: "short", day: "numeric", month: "short" })}
                          </span>
                          {regularised && <Chip tone="warning">Regularised</Chip>}
                          {!regularised && fixByDay.get(day) === "pending" && <Chip tone="neutral">Fix pending</Chip>}
                          {!regularised && fixByDay.get(day) === "rejected" && <Chip tone="danger">Fix rejected</Chip>}
                          {missed && <Chip tone="danger" dot>Missed</Chip>}
                        </div>
                        <div className="mt-1.5 h-1.5 w-full max-w-[14rem] overflow-hidden rounded-full bg-lavender/65">
                          <div
                            className={`h-full rounded-full transition-all ${missed ? "bg-coral" : pct >= 100 ? "bg-emerald" : "bg-navy/75"}`}
                            style={{ width: `${Math.max(pct, missed ? 12 : 4)}%` }}
                          />
                        </div>
                      </div>
                      <div className="flex shrink-0 items-center gap-2.5">
                        {missed && regulariseOn && fixable.some((f) => f.date === day) && (
                          <Link
                            href={`/attendance?fix=${day}#fix`}
                            className="rounded-full bg-lavender/80 px-3 py-1 text-xs font-bold text-navy transition-colors hover:bg-navy hover:text-white"
                          >
                            Fix
                          </Link>
                        )}
                        <span className="min-w-[3.2rem] text-right font-heading text-sm font-bold text-navy tabular-nums">
                          {formatHm(minutes)}
                        </span>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>

          {regulariseOn && (
            <div id="fix" className="scroll-mt-24">
              <Card className="p-5 sm:p-6">
                <h2 className="text-base font-bold">Fix a missed or late day</h2>
                <p className="mt-1 mb-4 text-xs leading-relaxed text-graphite/65">
                  Forgot to check in or out, or arrived late? Send a regularisation request to HR for any of the last {REG_WINDOW_DAYS} days.
                  {regLimit.cap !== null &&
                    ` You can send ${regLimit.cap} a month; ${Math.min(regUsed, regLimit.cap)} used for ${monthName(thisMonth)}.`}
                </p>
                <RegulariseForm days={fixable} initialDate={params.fix} limit={regLimit} />
                {fixes.length > 0 && (
                  <div className="mt-6 border-t border-lavender/80 pt-4">
                    <h3 className="mb-1 text-xs font-bold uppercase tracking-[0.14em] text-navy/55">Recent fix requests</h3>
                    <RequestList requests={fixes} />
                  </div>
                )}
              </Card>
            </div>
          )}
        </div>
      </div>

      {/* Role-specific attendance controls for HR & Managers */}
      {!isSuperAdmin && isHr && (
        <div className="flex flex-col gap-5">
          <Card className="flex flex-wrap items-center justify-between gap-3 border border-lavender p-5">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-navy/55">HR Attendance Controls</p>
              <h2 className="text-base font-bold text-navy">Company attendance</h2>
              <p className="text-xs text-graphite/65">
                Approve regularisations here. To correct a past day, pick the date in Team attendance below and tap Correct.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link href="/approvals" className="inline-flex items-center gap-1.5 rounded-full bg-navy px-4 py-2 text-xs font-bold text-white hover:bg-navy/90">
                <ClipboardCheck className="size-3.5" /> Regularisations
              </Link>
            </div>
          </Card>
          {offices.length > 0 && <OfficeMapManager offices={offices} readOnly heading />}
        </div>
      )}

      {!isSuperAdmin && !isHr && canApprove && (
        <Card className="flex flex-wrap items-center justify-between gap-3 border border-lavender p-5">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-navy/55">Manager View</p>
            <h2 className="text-base font-bold text-navy">Approvals</h2>
            <p className="text-xs text-graphite/65">Review your team&apos;s leave and WFH requests. Who&apos;s in today is in Team attendance below.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            {canApprove && (
              <Link href="/approvals" className="inline-flex items-center gap-1.5 rounded-full bg-lavender px-4 py-2 text-xs font-bold text-navy hover:bg-periwinkle">
                <ClipboardCheck className="size-3.5" /> Approvals
              </Link>
            )}
          </div>
        </Card>
      )}

      {canViewTeam && isVisible(flags, "team", me.role) && (
        <TeamSection
          params={params}
          isHr={isHr}
          corrector={regularisesOthers(me) && isVisible(flags, "regularisation", me.role) ? me : null}
        />
      )}
    </div>
  );
}

function SessionTimeline({ sessions }: { sessions: Session[] }) {
  return (
    <ul className="relative flex flex-col gap-3 pl-5">
      <span className="absolute bottom-3 left-[7px] top-3 w-px bg-lavender" aria-hidden />
      {[...sessions].reverse().map((s) => {
        const tone = s.auto_checked_out ? "warning" : STATUS[s.status].tone;
        const dotColor =
          s.status === "open" ? "bg-emerald ring-emerald/25" : s.status === "missed_punch" ? "bg-coral ring-coral/25" : "bg-navy ring-lavender";
        return (
          <li key={s.id} className="relative flex items-center justify-between gap-3 rounded-2xl bg-arctic/80 px-3.5 py-3 ring-1 ring-lavender/75">
            <span className={`absolute -left-5 top-1/2 size-2.5 -translate-y-1/2 rounded-full ring-4 ${dotColor}`} aria-hidden />
            <div className="min-w-0">
              <p className="text-sm font-semibold text-navy tabular-nums">
                {formatTime(s.check_in_at)} – {s.status === "open" ? "now" : formatTime(s.check_out_at)}
              </p>
              <p className="mt-0.5 text-xs text-graphite/65">{s.mode === "wfh" ? "Work from home" : s.office_name ?? "Office"}</p>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <Chip tone={tone} dot>
                {s.auto_checked_out ? "Auto out" : STATUS[s.status].label}
              </Chip>
              <span className="font-heading text-sm font-bold text-navy">
                <SessionDuration session={s} />
              </span>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
