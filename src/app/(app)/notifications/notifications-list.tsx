"use client";

import { useState } from "react";
import Link from "next/link";
import { Award, Bell, Cake, CalendarClock, ChevronRight, MapPinOff, MessageCircleQuestion, Receipt, Star, Users, Wallet } from "lucide-react";
import { Card, Chip, EmptyState } from "@/components/ui";
import { formatDate, formatTime } from "@/lib/format";
import { notificationCategory, notificationLink, notificationMessage, type NotificationCategory, type NotificationDetail } from "@/lib/notifications";

export type NotificationRow = NotificationDetail & {
  read_at: string | null;
  created_at: string;
};

type FilterKey = "all" | NotificationCategory;

const FILTERS: { key: FilterKey; label: string }[] = [
  { key: "all", label: "All" },
  { key: "requests", label: "Leave & Questions" },
  { key: "growth", label: "Appraisal & 1:1s" },
  { key: "team", label: "Birthdays & Badges" },
  { key: "payroll", label: "Salary & Attendance" },
  { key: "expenses", label: "Expenses" },
];

const categoryOf = (n: NotificationRow) => notificationCategory(n.kind);

function iconFor(n: NotificationRow) {
  if (n.kind === "birthday_today") return { Icon: Cake, cls: "bg-coral/15 text-coral" };
  if (n.kind === "request_question" || n.kind === "request_reply") return { Icon: MessageCircleQuestion, cls: "bg-amber/20 text-navy" };
  if (n.kind === "payslip_published" || n.kind === "salary_window_open") return { Icon: Wallet, cls: "bg-navy/10 text-navy" };
  if (n.kind === "missed_punch_reminder") return { Icon: CalendarClock, cls: "bg-coral/15 text-[#a3202a]" };
  if (n.kind === "attendance_corrected") return { Icon: CalendarClock, cls: "bg-amber/20 text-navy" };
  if (n.kind.startsWith("left_office_")) return { Icon: MapPinOff, cls: "bg-coral/15 text-[#a3202a]" };
  if (n.kind.startsWith("expense_")) return { Icon: Receipt, cls: "bg-emerald/15 text-emerald" };
  if (n.kind.startsWith("badge_")) return { Icon: Award, cls: "bg-lilac/30 text-navy" };
  if (n.kind.startsWith("appraisal_")) return { Icon: Star, cls: "bg-sky/25 text-navy" };
  if (n.kind.startsWith("meeting_")) return { Icon: Users, cls: "bg-sky/25 text-navy" };
  return { Icon: Bell, cls: "bg-lavender text-navy" };
}

export function NotificationsList({ rows, viewerId }: { rows: NotificationRow[]; viewerId: string }) {
  const [filter, setFilter] = useState<FilterKey>("all");
  const visible = filter === "all" ? rows : rows.filter((r) => categoryOf(r) === filter);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap gap-2">
        {FILTERS.map((f) => {
          const count = f.key === "all" ? rows.length : rows.filter((r) => categoryOf(r) === f.key).length;
          return (
            <button
              key={f.key}
              type="button"
              onClick={() => setFilter(f.key)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition-colors ${
                filter === f.key
                  ? "bg-navy text-white shadow-sm"
                  : "bg-white text-navy/80 ring-1 ring-lavender hover:bg-lavender/50"
              }`}
            >
              {f.label}
              {count > 0 ? ` · ${count}` : ""}
            </button>
          );
        })}
      </div>

      <Card>
        {visible.length === 0 ? (
          <EmptyState
            icon={Bell}
            title={filter === "all" ? "No notifications yet" : "Nothing in this category"}
            subtitle="Approvals, questions on requests, appraisals, 1:1s, birthdays in your team, payslips, missed punches and expenses appear here."
          />
        ) : (
          <ul className="divide-y divide-lavender/75">
            {visible.map((n) => {
              const { Icon, cls } = iconFor(n);
              const isQuestion = n.kind === "request_question";
              return (
                <li key={n.id}>
                  <Link
                    href={notificationLink(n)}
                    className="group -mx-2 flex items-center gap-3.5 rounded-2xl px-2 py-3.5 transition-colors hover:bg-arctic"
                  >
                    <span className={`relative flex size-10 shrink-0 items-center justify-center rounded-xl ${cls}`}>
                      <Icon className="size-4.5" strokeWidth={2} />
                      {!n.read_at && (
                        <span
                          className="absolute -right-0.5 -top-0.5 size-2.5 rounded-full bg-navy ring-2 ring-white"
                          aria-label="Unread"
                        />
                      )}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className={`block text-sm ${n.read_at ? "text-graphite/85" : "font-semibold text-navy"}`}>
                        {notificationMessage(n, viewerId)}
                      </span>
                      <span className="mt-1 flex flex-wrap items-center gap-2 text-xs text-graphite/55">
                        <span>
                          {formatDate(n.created_at, { day: "numeric", month: "short" })}, {formatTime(n.created_at)}
                        </span>
                        {isQuestion && <Chip tone="warning">Reply needed</Chip>}
                        {n.kind === "birthday_today" && <Chip tone="badge">Birthday</Chip>}
                        {(n.kind === "payslip_published" || n.kind === "salary_window_open") && <Chip tone="success">Payroll</Chip>}
                        {n.kind === "missed_punch_reminder" && <Chip tone="danger">Regularise</Chip>}
                        {n.kind === "attendance_corrected" && <Chip tone="warning">Attendance</Chip>}
                        {n.kind === "left_office_checked_out" && <Chip tone="danger">Left office</Chip>}
                        {n.kind === "meeting_proposed" && <Chip tone="warning">Reply needed</Chip>}
                      </span>
                    </span>
                    <ChevronRight className="size-4 shrink-0 text-navy/35 transition-transform group-hover:translate-x-0.5 group-hover:text-navy" strokeWidth={2} />
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </Card>
    </div>
  );
}
