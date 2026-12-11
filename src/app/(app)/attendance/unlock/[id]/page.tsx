import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { Avatar, Card, PageHeader } from "@/components/ui";
import { formatTime } from "@/lib/format";
import { can } from "@/lib/roles";
import { requireEmployee } from "@/lib/session";
import { createClient } from "@/lib/supabase/server";
import { UnlockForm } from "./unlock-form";

// Opened from a "checked out after leaving the office" notification (decision-log #51).
// HR sees who left and can allow check-in again today; the employee sees why they can't.
export default async function UnlockCheckInPage({ params }: { params: Promise<{ id: string }> }) {
  const me = await requireEmployee();
  const { id } = await params;
  const isHr = can(me.role, "manageEmployees");
  const self = id === me.id;
  if (!isHr && !self) notFound();

  const supabase = await createClient();
  const [{ data: person }, { data: lastOut }, { data: locked }] = await Promise.all([
    supabase.from("employees").select("id,full_name,photo_url,designation").eq("id", id).maybeSingle<{
      id: string;
      full_name: string;
      photo_url: string | null;
      designation: string | null;
    }>(),
    supabase
      .from("attendance_sessions")
      .select("check_out_at")
      .eq("employee_id", id)
      .eq("auto_checked_out", true)
      .order("check_out_at", { ascending: false })
      .limit(1)
      .maybeSingle<{ check_out_at: string }>(),
    supabase.rpc("checkin_locked", { p_employee: id, p_day: new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" }) }),
  ]);
  if (!person) notFound();

  return (
    <div className="flex flex-col gap-5 animate-fade-up">
      <Link
        href="/attendance"
        className="inline-flex w-fit items-center gap-1.5 rounded-full bg-white px-3.5 py-1.5 text-xs font-bold text-navy ring-1 ring-lavender transition-colors hover:bg-lavender/50"
      >
        <ChevronLeft className="size-3.5" strokeWidth={2.2} /> Attendance
      </Link>
      <PageHeader title="Left the office" />
      <Card className="flex flex-col gap-4">
        <div className="flex items-center gap-3">
          <Avatar name={person.full_name} src={person.photo_url} />
          <div>
            <p className="font-bold text-navy">{self ? "You" : person.full_name}</p>
            {person.designation && <p className="text-xs text-graphite/65">{person.designation}</p>}
          </div>
        </div>
        <p className="text-sm text-graphite/80">
          {self ? "You were" : `${person.full_name} was`} away from the office for more than 2 minutes and checked out
          {lastOut ? ` at ${formatTime(lastOut.check_out_at)}` : ""}.{" "}
          {locked ? "Check-in is blocked for the rest of today." : "Check-in is allowed again today."}
        </p>
        {locked && isHr && <UnlockForm employeeId={person.id} />}
        {locked && !isHr && <p className="text-xs text-graphite/65">Ask HR to allow check-in again today.</p>}
      </Card>
    </div>
  );
}
