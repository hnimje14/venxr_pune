import { CalendarClock, Video } from "lucide-react";
import { Avatar, Card, Chip, EmptyState, PageHeader, SectionLabel } from "@/components/ui";
import { PresenceLegend } from "@/components/presence";
import { istDate } from "@/lib/format";
import { MEETING_STATUS, meetingWhen, oneOnOnePartners, type Meeting } from "@/lib/meetings";
import { getPresence } from "@/lib/presence-server";
import { requireEmployee } from "@/lib/session";
import { createClient } from "@/lib/supabase/server";
import { MeetingActions, MeetingLinkForm, ScheduleMeetingForm } from "./meeting-forms";

export const dynamic = "force-dynamic";

type Person = { id: string; full_name: string; photo_url: string | null; designation: string | null; manager_id: string | null };
type Row = Meeting & { organiser: Person | Person[] | null; attendee: Person | Person[] | null };
const one = <T,>(v: T | T[] | null): T | null => (Array.isArray(v) ? (v[0] ?? null) : v);

// 1:1 meetings (decision-log #28): a manager and a direct report propose times to each other;
// once accepted the meeting shows on both calendars. Only those two people see it.
export default async function MeetingsPage() {
  const me = await requireEmployee();
  const supabase = await createClient();
  const cols = "id,full_name,photo_url,designation,manager_id";
  const [{ data: peopleData }, { data: meetingData }, presence] = await Promise.all([
    supabase.from("employees").select(cols).eq("active", true).or(`manager_id.eq.${me.id}${me.manager_id ? `,id.eq.${me.manager_id}` : ""}`),
    supabase
      .from("one_on_ones")
      .select(`id,organiser_id,attendee_id,starts_at,minutes,agenda,status,response_note,meeting_link,organiser:employees!one_on_ones_organiser_id_fkey(${cols}),attendee:employees!one_on_ones_attendee_id_fkey(${cols})`)
      .gte("starts_at", new Date(Date.now() - 30 * 86_400_000).toISOString())
      .order("starts_at"),
    getPresence(),
  ]);
  const { manager, reports } = oneOnOnePartners(me.id, me.manager_id, (peopleData ?? []) as Person[]);
  const partners = [...(manager ? [manager] : []), ...reports];
  const now = Date.now();
  const rows = ((meetingData ?? []) as unknown as Row[]).map((m) => {
    const other = one(m.organiser_id === me.id ? m.attendee : m.organiser);
    return { ...m, other, mine: m.organiser_id === me.id, ended: Date.parse(m.starts_at) + m.minutes * 60_000 < now };
  });
  const toAnswer = rows.filter((m) => !m.mine && m.status === "proposed" && !m.ended);
  const upcoming = rows.filter((m) => !m.ended && (m.status === "accepted" || (m.mine && m.status === "proposed")));
  const history = rows.filter((m) => m.ended || m.status === "declined" || m.status === "cancelled").reverse().slice(0, 15);

  const list = (items: typeof rows, empty: string) =>
    items.length === 0 ? (
      <p className="px-1 text-sm text-graphite/60">{empty}</p>
    ) : (
      <ul className="flex flex-col gap-2.5">
        {items.map((m) => (
          <li key={m.id} id={`m-${m.id}`} className="scroll-mt-24 rounded-[1.75rem] target:ring-2 target:ring-navy">
            <Card className="py-4">
              <div className="flex items-start gap-3">
                {m.other && <Avatar name={m.other.full_name} src={m.other.photo_url} size={40} presence={presence[m.other.id]} />}
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold text-navy">
                    1:1 with {m.other?.full_name ?? "a former colleague"}
                    <span className="font-normal text-graphite/60"> · {m.mine ? "you asked" : "they asked"}</span>
                  </p>
                  <p className="mt-0.5 text-sm text-graphite/80">{meetingWhen(m.starts_at, m.minutes)}</p>
                  {m.agenda && <p className="mt-1 text-xs text-graphite/65">Agenda: {m.agenda}</p>}
                  {m.response_note && <p className="mt-1 text-xs text-graphite/65">Note: {m.response_note}</p>}
                  {m.meeting_link && !m.ended && m.status !== "declined" && m.status !== "cancelled" && (
                    <a
                      href={m.meeting_link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-2 inline-flex min-h-9 items-center gap-1.5 rounded-full bg-navy px-4 text-xs font-bold text-white"
                    >
                      <Video className="size-4" strokeWidth={2} /> Join on Teams
                    </a>
                  )}
                </div>
                <Chip tone={m.ended && m.status === "accepted" ? "neutral" : MEETING_STATUS[m.status].tone}>
                  {m.ended && m.status === "accepted" ? "Done" : m.ended && m.status === "proposed" ? "Expired" : MEETING_STATUS[m.status].label}
                </Chip>
              </div>
              {!m.ended && (m.status === "proposed" || m.status === "accepted") && (
                <div className="mt-2">
                  <MeetingLinkForm id={m.id} link={m.meeting_link} />
                </div>
              )}
              {!m.ended && (m.status === "proposed" || m.status === "accepted") && (
                <MeetingActions id={m.id} canAnswer={!m.mine && m.status === "proposed"} firstName={m.other?.full_name.split(" ")[0] ?? "them"} />
              )}
            </Card>
          </li>
        ))}
      </ul>
    );

  return (
    <div className="flex flex-col gap-5 animate-fade-up">
      <PageHeader
        eyebrow="Growth"
        title="1:1 meetings"
        subtitle="Ask your manager or a direct report for a 1:1. Once they accept, it's on both your calendars."
      />

      {partners.length === 0 ? (
        <Card>
          <EmptyState icon={CalendarClock} title="No one to meet 1:1 yet" subtitle="1:1s are between a manager and their direct reports. Once you have a manager or a report, you can schedule one here." />
        </Card>
      ) : (
        <section className="flex flex-col gap-2">
          <SectionLabel>Schedule a 1:1</SectionLabel>
          <Card>
            <ScheduleMeetingForm
              partners={partners.map((p) => ({ id: p.id, name: p.full_name, relation: p.id === manager?.id ? "Your manager" : "Reports to you" }))}
              today={istDate()}
            />
          </Card>
        </section>
      )}

      {toAnswer.length > 0 && (
        <section className="flex flex-col gap-2">
          <SectionLabel>Waiting for your answer · {toAnswer.length}</SectionLabel>
          {list(toAnswer, "")}
        </section>
      )}

      <section className="flex flex-col gap-2">
        <SectionLabel>Upcoming</SectionLabel>
        {list(upcoming, "Nothing scheduled. Accepted 1:1s also show on your calendar on Home.")}
      </section>

      {history.length > 0 && (
        <section className="flex flex-col gap-2">
          <SectionLabel>Last 30 days</SectionLabel>
          {list(history, "")}
        </section>
      )}

      <PresenceLegend className="px-1" />
    </div>
  );
}
