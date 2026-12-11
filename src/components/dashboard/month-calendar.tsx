"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Cake, CalendarClock, CalendarRange, ChevronRight, Clock, Laptop, Receipt, Users, Wrench, X } from "lucide-react";
import { PresenceDot } from "@/components/presence";
import { Chip } from "@/components/ui";
import { formatDuration } from "@/lib/attendance";
import { dayStatus, monthGrid, monthTitle } from "@/lib/calendar";
import type { CalendarDayDetail, CalendarRequestItem } from "@/lib/dashboard-server";
import { CATEGORY_LABEL, EXPENSE_STATUS, formatInr } from "@/lib/expenses";
import { formatDate, formatTime } from "@/lib/format";
import type { PresenceMap } from "@/lib/presence";
import { describeDates, STATUS_CHIP, type Half } from "@/lib/requests";

export type UpcomingLeave = { id: string; start: string; end: string; half: Half; label: string; pending: boolean };

const WEEKDAYS = ["M", "T", "W", "T", "F", "S", "S"];

/** Interactive month-at-a-glance calendar: tap any date to see everything on it (status, hours, leave/WFH, 1:1s, appraisal window, attendance fixes, expenses, birthdays); the day panel scrolls into view and takes focus. */
export function MonthCalendar({
  year,
  month,
  today,
  days,
  upcoming,
  presence = {},
}: {
  year: number;
  month: number;
  today: string;
  days: Record<string, CalendarDayDetail>;
  upcoming: UpcomingLeave[];
  presence?: PresenceMap;
}) {
  const [selected, setSelected] = useState<string | null>(null);
  const detail = selected ? days[selected] : undefined;
  const status = selected ? dayStatus(selected, today, detail) : null;
  const panel = useRef<HTMLDivElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);

  // Bring the chosen day's panel into view and move focus to it (screen readers announce the date).
  useEffect(() => {
    if (!selected || !panel.current) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    panel.current.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "nearest" });
    heading.current?.focus({ preventScroll: true });
  }, [selected]);

  return (
    <section className="rounded-[1.75rem] bg-white p-5 shadow-venxr ring-1 ring-lavender/90">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-base font-bold tracking-tight">{monthTitle(year, month)}</h2>
        <div className="flex flex-wrap items-center gap-2.5 text-[11px] font-medium text-graphite/70">
          <span className="inline-flex items-center gap-1">
            <span className="size-2 rounded-full bg-periwinkle" aria-hidden /> Leave
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="size-2 rounded-full bg-lilac" aria-hidden /> WFH
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="size-2 rounded-full bg-amber" aria-hidden /> Pending
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="size-2 rounded-full bg-emerald" aria-hidden /> Worked
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="size-2 rounded-full bg-navy" aria-hidden /> Expense
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="size-2 rounded-full bg-sky" aria-hidden /> 1:1
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="size-2 rounded-sm bg-sky/40 ring-1 ring-sky" aria-hidden /> Appraisal
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="size-2 rounded-sm bg-coral/25 ring-1 ring-coral" aria-hidden /> Holiday
          </span>
        </div>
      </div>

      <table className="mt-4 w-full table-fixed text-center text-sm">
        <thead>
          <tr>
            {WEEKDAYS.map((d, i) => (
              <th key={i} scope="col" className="pb-2 text-xs font-medium text-graphite/55">
                {d}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {monthGrid(year, month).map((week, w) => (
            <tr key={w}>
              {week.map((day, i) => (
                <td key={i} className="py-0.5">
                  {day && (
                    <DayCell
                      day={day}
                      isToday={day === today}
                      isSelected={day === selected}
                      weekend={i >= 5}
                      detail={days[day]}
                      onSelect={() => setSelected((prev) => (prev === day ? null : day))}
                    />
                  )}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>

      {/* Clicked Day Detail Drawer — only shown after tapping a date */}
      {selected && (
        <div ref={panel} role="region" aria-labelledby="calendar-day-heading" className="mt-4 scroll-mt-24 scroll-mb-28 rounded-2xl bg-arctic/85 p-4 ring-1 ring-lavender animate-fade-up">
          <div className="flex items-center justify-between gap-2 border-b border-lavender/80 pb-2.5">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-navy/55">Day summary</p>
              <h3 id="calendar-day-heading" ref={heading} tabIndex={-1} className="text-sm font-bold text-navy outline-none">
                {formatDate(`${selected}T00:00:00+05:30`, { weekday: "long", day: "numeric", month: "short", year: "numeric" })}
              </h3>
              {status && (
                <span className="mt-1 inline-flex">
                  <Chip tone={status.tone} dot>
                    {status.label}
                  </Chip>
                </span>
              )}
            </div>
            <div className="flex items-center gap-1.5">
              {selected === today ? (
                <Chip tone="neutral">Today</Chip>
              ) : (
                <button
                  type="button"
                  onClick={() => setSelected(today)}
                  className="rounded-full bg-white px-2.5 py-1 text-[11px] font-bold text-navy ring-1 ring-lavender transition-colors hover:bg-lavender/50"
                >
                  Jump to today
                </button>
              )}
              <button
                type="button"
                aria-label="Close day summary"
                onClick={() => setSelected(null)}
                className="flex size-7 items-center justify-center rounded-full bg-white text-navy/70 ring-1 ring-lavender transition-colors hover:bg-lavender/60 hover:text-navy"
              >
                <X className="size-3.5" />
              </button>
            </div>
          </div>

        <div className="mt-3 flex flex-col gap-3 text-xs">
          {detail?.holiday && (
            <p className="rounded-xl bg-coral/15 px-3 py-2 font-semibold text-navy ring-1 ring-coral/40">
              Company holiday: {detail.holiday}. It doesn&apos;t count as a leave or WFH day.
            </p>
          )}

          {/* 1. Work hours & sessions */}
          <div className="rounded-xl bg-white p-3 ring-1 ring-lavender/75">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 font-bold text-navy">
                <Clock className="size-3.5 text-emerald" strokeWidth={2.2} /> Work logged
              </span>
              <span className="font-heading text-sm font-bold text-navy tabular-nums">
                {detail && detail.totalMinutes > 0 ? formatDuration(detail.totalMinutes) : "0m"}
              </span>
            </div>
            {detail && detail.sessions.length > 0 ? (
              <ul className="mt-2 space-y-1 border-t border-lavender/60 pt-2">
                {detail.sessions.map((s) => (
                  <li key={s.id} className="flex items-center justify-between gap-2 text-[11px] text-graphite/75">
                    <span>
                      {formatTime(s.checkInAt)} – {s.status === "open" ? "now" : formatTime(s.checkOutAt)} ·{" "}
                      {s.mode === "wfh" ? "WFH" : s.officeName ?? "Office"}
                    </span>
                    <span className="font-semibold text-navy tabular-nums">
                      {s.status === "missed_punch" ? (
                        <Link href={`/attendance?fix=${selected}#fix`} className="text-[#a3202a] underline">
                          Missed · Fix
                        </Link>
                      ) : (
                        formatDuration(
                          s.status === "open"
                            ? Math.max(0, Math.floor((Date.now() - Date.parse(s.checkInAt)) / 60000))
                            : s.minutes,
                        )
                      )}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-1 text-[11px] text-graphite/55">No check-in recorded for this date.</p>
            )}
          </div>

          {/* 2. Leave & WFH */}
          {detail && detail.requests.length > 0 && (
            <div className="rounded-xl bg-white p-3 ring-1 ring-lavender/75">
              <p className="mb-1.5 inline-flex items-center gap-1.5 font-bold text-navy">
                <Laptop className="size-3.5 text-lilac" strokeWidth={2.2} /> Leave &amp; WFH
              </p>
              <ul className="space-y-1.5">
                {detail.requests.map((r) => (
                  <li key={`${r.id}-${r.kind}`}>
                    <Link
                      href={`/requests/${r.id}`}
                      className="flex items-center justify-between gap-2 rounded-lg py-0.5 text-[11px] hover:underline"
                    >
                      <span className="font-semibold text-navy">
                        {r.label}
                        {r.half ? ` (${r.half} half)` : ""}
                      </span>
                      <span className="flex items-center gap-1">
                        <Chip tone={STATUS_CHIP[r.status].tone}>{STATUS_CHIP[r.status].label}</Chip>
                        <ChevronRight className="size-3 text-navy/50" />
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* 1:1s and the appraisal window */}
          {detail && detail.meetings.length > 0 && (
            <div className="rounded-xl bg-white p-3 ring-1 ring-lavender/75">
              <p className="mb-1.5 inline-flex items-center gap-1.5 font-bold text-navy">
                <Users className="size-3.5 text-sky" strokeWidth={2.2} /> 1:1 meetings
              </p>
              <ul className="space-y-1.5">
                {detail.meetings.map((m) => (
                  <li key={m.id}>
                    <Link href={`/meetings#m-${m.id}`} className="flex items-center justify-between gap-2 text-[11px] hover:underline">
                      <span className="min-w-0 truncate">
                        <strong className="text-navy">With {m.withName}</strong>
                        {m.agenda ? <span className="text-graphite/70"> · {m.agenda}</span> : null}
                      </span>
                      <span className="shrink-0 font-semibold text-navy">{formatTime(m.startsAt)} · {m.minutes} min</span>
                    </Link>
                    {m.link && (
                      <a href={m.link} target="_blank" rel="noopener noreferrer" className="mt-1 inline-flex text-[11px] font-bold text-navy underline underline-offset-2">
                        Join on Teams
                      </a>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          )}
          {detail && detail.appraisals.length > 0 && (
            <div className="rounded-xl bg-white p-3 ring-1 ring-lavender/75">
              <p className="mb-1.5 inline-flex items-center gap-1.5 font-bold text-navy">
                <CalendarRange className="size-3.5 text-sky" strokeWidth={2.2} /> Appraisal
              </p>
              <ul className="space-y-1">
                {detail.appraisals.map((a) => (
                  <li key={a.id}>
                    <Link href={`/appraisal?cycle=${a.id}`} className="flex items-center justify-between gap-2 text-[11px] hover:underline">
                      <span className="font-semibold text-navy">{a.label}</span>
                      <span className="text-graphite/70">
                        {a.from === selected ? "Reviews start" : a.to === selected ? "Last day for reviews" : "Review window"}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* 3. Expenses on this day */}
          <div className="rounded-xl bg-white p-3 ring-1 ring-lavender/75">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 font-bold text-navy">
                <Receipt className="size-3.5 text-navy" strokeWidth={2.2} /> Expenses
              </span>
              {detail && detail.expenses.length > 0 && (
                <span className="font-heading text-xs font-bold text-navy tabular-nums">
                  {formatInr(detail.expenses.reduce((sum, e) => sum + e.amount, 0))}
                </span>
              )}
            </div>
            {detail && detail.expenses.length > 0 ? (
              <ul className="mt-2 space-y-1.5 border-t border-lavender/60 pt-2">
                {detail.expenses.map((ex) => (
                  <li key={ex.id}>
                    <Link href={`/expenses/${ex.id}`} className="flex items-center justify-between gap-2 text-[11px] hover:underline">
                      <span className="min-w-0 truncate text-graphite/80">
                        <strong className="text-navy">{CATEGORY_LABEL[ex.category]}</strong> · {ex.description}
                      </span>
                      <span className="flex shrink-0 items-center gap-1.5">
                        <Chip tone={EXPENSE_STATUS[ex.status].tone}>{EXPENSE_STATUS[ex.status].label}</Chip>
                        <span className="font-bold text-navy tabular-nums">{formatInr(ex.amount)}</span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-1 text-[11px] text-graphite/55">No expenses claimed on this day.</p>
            )}
          </div>

          {/* 4. Birthdays & attendance fixes */}
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <div className="rounded-xl bg-white p-3 ring-1 ring-lavender/75">
              <p className="inline-flex items-center gap-1.5 font-bold text-navy">
                <Cake className="size-3.5 text-coral" strokeWidth={2.2} /> Birthdays
              </p>
              {detail && detail.birthdays?.length > 0 ? (
                <ul className="mt-1.5 space-y-1">
                  {detail.birthdays.map((b) => (
                    <li key={b.id}>
                      <Link href={`/people/${b.id}`} className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-navy hover:underline">
                        {presence[b.id] && <PresenceDot status={presence[b.id]} size={7} />}
                        {b.name}&apos;s birthday
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-1 text-[11px] text-graphite/55">No team birthdays recorded.</p>
              )}
            </div>
            <div className="rounded-xl bg-white p-3 ring-1 ring-lavender/75">
              <p className="inline-flex items-center gap-1.5 font-bold text-navy">
                <Wrench className="size-3.5 text-navy" strokeWidth={2.2} /> Attendance fix
              </p>
              {detail && detail.fixes.length > 0 ? (
                <ul className="mt-1.5 space-y-1">
                  {detail.fixes.map((f) => (
                    <li key={f.id}>
                      <Link href={`/requests/${f.id}`} className="flex items-center justify-between gap-2 text-[11px] hover:underline">
                        <span className="font-semibold text-navy">{f.byHr ? "Corrected by HR" : "Your fix request"}</span>
                        <Chip tone={STATUS_CHIP[f.status].tone}>{f.status === "approved" ? "Regularised" : STATUS_CHIP[f.status].label}</Chip>
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-1 text-[11px] text-graphite/55">No fix requested for this day.</p>
              )}
            </div>
          </div>
        </div>
        </div>
      )}

      {upcoming.length > 0 && (
        <ul className="mt-4 flex flex-col gap-2 border-t border-lavender/80 pt-3.5 text-xs">
          <li className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-navy/55">
            <CalendarClock className="size-3.5" strokeWidth={2} /> Upcoming requests
          </li>
          {upcoming.map((u) => (
            <li key={u.id}>
              <Link href={`/requests/${u.id}`} className="flex items-center gap-2.5 rounded-xl px-1 py-1 transition-colors hover:bg-arctic">
                <span className={`size-2.5 shrink-0 rounded-full ${u.pending ? "bg-amber" : "bg-periwinkle"}`} aria-hidden />
                <span className="font-bold text-navy">{describeDates(u.start, u.end, u.half)}</span>
                <span className="truncate text-graphite/70">
                  {u.label}
                  {u.pending && " · pending"}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function DayCell({
  day,
  isToday,
  isSelected,
  weekend,
  detail,
  onSelect,
}: {
  day: string;
  isToday: boolean;
  isSelected: boolean;
  weekend: boolean;
  detail?: CalendarDayDetail;
  onSelect: () => void;
}) {
  const n = Number(day.slice(8));
  const reqs: CalendarRequestItem[] = detail?.requests ?? [];
  const hasApprovedLeave = reqs.some((r) => r.kind === "leave" && r.status === "approved");
  const hasApprovedWfh = reqs.some((r) => r.kind === "wfh" && r.status === "approved");
  const hasPending = reqs.some((r) => r.status === "pending");
  const worked = (detail?.totalMinutes ?? 0) > 0;
  const hasExpense = (detail?.expenses.length ?? 0) > 0;
  const hasBirthday = (detail?.birthdays?.length ?? 0) > 0;
  const hasMeeting = (detail?.meetings?.length ?? 0) > 0;
  const inAppraisal = (detail?.appraisals?.length ?? 0) > 0;
  const holiday = detail?.holiday ?? null;

  const pillStyle = isToday
    ? "bg-navy font-bold text-white"
    : hasApprovedLeave
      ? "bg-lavender font-bold text-navy"
      : hasApprovedWfh
        ? "bg-lilac/35 font-bold text-navy"
        : hasPending
          ? "bg-amber/25 font-bold text-navy"
          : holiday
            ? "bg-coral/20 font-semibold text-navy"
            : inAppraisal
              ? "bg-sky/25 font-semibold text-navy"
              : weekend
              ? "text-graphite/40"
              : "font-medium text-graphite hover:bg-arctic";

  const selectedRing = isSelected && !isToday ? "ring-2 ring-navy" : isSelected && isToday ? "ring-2 ring-sky ring-offset-1" : "";

  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={isSelected}
      aria-current={isToday ? "date" : undefined}
      title={holiday ?? undefined}
      className="group mx-auto flex flex-col items-center py-0.5 focus:outline-none"
    >
      <span className={`flex size-8 items-center justify-center rounded-full tabular-nums transition-all ${pillStyle} ${selectedRing}`}>
        {n}
      </span>
      <span className="mt-0.5 flex h-1.5 items-center gap-0.5" aria-hidden>
        {worked && <span className="size-1 rounded-full bg-emerald" />}
        {hasExpense && <span className="size-1 rounded-full bg-navy" />}
        {hasBirthday && <span className="size-1 rounded-full bg-coral" />}
        {hasMeeting && <span className="size-1 rounded-full bg-sky" />}
        {hasApprovedWfh && hasApprovedLeave && <span className="size-1 rounded-full bg-lilac" />}
      </span>
    </button>
  );
}
