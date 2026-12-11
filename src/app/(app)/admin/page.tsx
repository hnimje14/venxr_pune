import Link from "next/link";
import { redirect } from "next/navigation";
import { Award, CalendarCog, ChevronRight, PartyPopper, FileText, MapPin, Users, Wallet, type LucideIcon } from "lucide-react";
import { Card, Chip, Field, PageHeader } from "@/components/ui";
import { FEATURE_DEFAULTS, getFeatureFlags, type Feature } from "@/lib/features";
import { can, ROLE_LABEL, type Role } from "@/lib/roles";
import { requireEmployee } from "@/lib/session";
import { createClient } from "@/lib/supabase/server";
import { setFeatureFlag } from "./actions";

const FEATURE_LABEL: Record<Feature, string> = {
  attendance: "Attendance (check-in / out)",
  leave: "Leave",
  wfh: "Work from home",
  regularisation: "Regularisation",
  team: "Team views and CSV",
  org: "Org chart",
  policies: "Policy centre",
  expenses: "Expense claims",
  badges: "Badges and recognition",
};

export default async function AdminPage() {
  const me = await requireEmployee();
  if (!can(me.role, "manageEmployees")) redirect("/");
  const isSuperAdmin = can(me.role, "configureCompany");

  const supabase = await createClient();
  const [{ data: employees }, { data: offices }, flags] = await Promise.all([
    supabase.from("employees").select("role,active,auth_user_id"),
    supabase.from("offices").select("id,name,corners").order("name"),
    getFeatureFlags(),
  ]);
  const active = (employees ?? []).filter((e) => e.active);
  const countFor = (role: Role) => active.filter((e) => e.role === role).length;
  const signedIn = active.filter((e) => e.auth_user_id).length;

  return (
    <div className="flex flex-col gap-5 animate-fade-up">
      <PageHeader
        eyebrow="Configuration"
        title="Admin console"
        subtitle={
          isSuperAdmin
            ? "People overview, leave policies, badges, salaries, and feature rollouts."
            : "People overview, offices, leave policies, and feature rollouts."
        }
      />

      <div className={`grid grid-cols-2 gap-3 ${isSuperAdmin ? "" : "sm:grid-cols-3"}`}>
        <Card className="p-4">
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-navy/50">Active staff</p>
          <p className="mt-1 font-heading text-3xl font-bold text-navy tabular-nums">{active.length}</p>
        </Card>
        <Card className="p-4">
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-navy/50">Signed in</p>
          <p className="mt-1 font-heading text-3xl font-bold text-navy tabular-nums">{signedIn}</p>
        </Card>
        {!isSuperAdmin && (
          <Card className="col-span-2 p-4 sm:col-span-1">
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-navy/50">Offices</p>
            <p className="mt-1 font-heading text-3xl font-bold text-navy tabular-nums">{offices?.length ?? 0}</p>
          </Card>
        )}
      </div>

      <div className="flex flex-col gap-5 lg:grid lg:grid-cols-12 lg:items-start lg:gap-6">
        <div className="flex flex-col gap-5 lg:col-span-6">
          <Card>
            <h2 className="mb-1 text-base font-bold">Role breakdown</h2>
            <dl>
              {(Object.keys(ROLE_LABEL) as Role[]).map((r) => (
                <Field key={r} label={ROLE_LABEL[r]} value={countFor(r)} />
              ))}
            </dl>
          </Card>

          {!isSuperAdmin && (
            <Card>
              <div className="mb-2 flex items-center justify-between">
                <h2 className="text-base font-bold">Offices</h2>
              </div>
              {offices && offices.length > 0 ? (
                <ul className="divide-y divide-lavender/75">
                  {offices.map((o) => (
                    <li key={o.id} className="flex items-center gap-2.5 py-3 text-sm">
                      <span className="flex size-8 items-center justify-center rounded-xl bg-arctic text-navy ring-1 ring-lavender">
                        <MapPin className="size-4" strokeWidth={2} />
                      </span>
                      <span className="flex-1 font-medium text-navy">{o.name}</span>
                      {!o.corners && <Chip>No corners</Chip>}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="py-2 text-sm text-graphite/65">A super-admin needs to add one.</p>
              )}
            </Card>
          )}

          {can(me.role, "manageLeave") && (
            <Link href="/admin/leave" className="group block">
              <Card interactive className="flex items-center gap-3.5">
                <span className="flex size-11 items-center justify-center rounded-2xl bg-lavender/80 text-navy">
                  <CalendarCog className="size-5" strokeWidth={2} />
                </span>
                <span className="flex-1">
                  <span className="block font-heading text-sm font-bold text-navy">Leave & WFH setup</span>
                  <span className="block text-xs text-graphite/65">Leave types, yearly quotas, balance sync, WFH cap</span>
                </span>
                <ChevronRight className="size-4 text-navy/45 transition-transform group-hover:translate-x-0.5 group-hover:text-navy" strokeWidth={2} />
              </Card>
            </Link>
          )}

          {can(me.role, "manageLeave") && (
            <AdminLink href="/admin/holidays" icon={PartyPopper} title="Holidays" text="Company holidays: on everyone's calendar, skipped by leave and WFH" />
          )}

          <Link href="/admin/badges" className="group block">
            <Card interactive className="flex items-center gap-3.5">
              <span className="flex size-11 items-center justify-center rounded-2xl bg-lavender/80 text-navy">
                <Award className="size-5" strokeWidth={2} />
              </span>
              <span className="flex-1">
                <span className="block font-heading text-sm font-bold text-navy">Create Badges</span>
                <span className="block text-xs text-graphite/65">Define what managers can recognise people for</span>
              </span>
              <ChevronRight className="size-4 text-navy/45 transition-transform group-hover:translate-x-0.5 group-hover:text-navy" strokeWidth={2} />
            </Card>
          </Link>

          <Link href="/admin/employees" className="group block">
            <Card interactive className="flex items-center gap-3.5">
              <span className="flex size-11 items-center justify-center rounded-2xl bg-lavender/80 text-navy">
                <Users className="size-5" strokeWidth={2} />
              </span>
              <span className="flex-1">
                <span className="block font-heading text-sm font-bold text-navy">Manage employees</span>
                <span className="block text-xs text-graphite/65">Add people, change managers and roles, upload the HR sheet</span>
              </span>
              <ChevronRight className="size-4 text-navy/45 transition-transform group-hover:translate-x-0.5 group-hover:text-navy" strokeWidth={2} />
            </Card>
          </Link>

          <AdminLink href="/people" icon={Wallet} title="Salaries and payslips" text="Open anyone's profile to set pay or add a payslip" />
          {can(me.role, "publishPolicies") && (
            <AdminLink href="/documents" icon={FileText} title="Policies" text="Publish, version or withdraw company policies" />
          )}
        </div>

        <div className="flex flex-col gap-5 lg:col-span-6">
          {isSuperAdmin && (
            <Card>
              <h2 className="text-base font-bold">Feature flags</h2>
              <p className="mt-1 mb-3 text-xs leading-relaxed text-graphite/65">
                You always see every module. Staff see only modules switched on here.
              </p>
              <ul className="divide-y divide-lavender/75">
                {(Object.keys(FEATURE_DEFAULTS) as Feature[]).map((key) => (
                  <li key={key} className="flex items-center justify-between gap-3 py-3">
                    <span className="text-sm font-medium text-graphite">{FEATURE_LABEL[key]}</span>
                    <form action={setFeatureFlag} className="flex items-center gap-2">
                      <input type="hidden" name="key" value={key} />
                      <input type="hidden" name="enabled" value={String(!flags[key])} />
                      <Chip tone={flags[key] ? "success" : "neutral"} dot>
                        {flags[key] ? "On" : "Off"}
                      </Chip>
                      <button className="rounded-full bg-white px-3 py-1 text-xs font-bold text-navy ring-1 ring-periwinkle transition-colors hover:bg-navy hover:text-white">
                        {flags[key] ? "Turn off" : "Turn on"}
                      </button>
                    </form>
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}

function AdminLink({ href, icon: Icon, title, text }: { href: string; icon: LucideIcon; title: string; text: string }) {
  return (
    <Link href={href} className="group block">
      <Card interactive className="flex items-center gap-3.5">
        <span className="flex size-11 items-center justify-center rounded-2xl bg-lavender/80 text-navy">
          <Icon className="size-5" strokeWidth={2} />
        </span>
        <span className="flex-1">
          <span className="block font-heading text-sm font-bold text-navy">{title}</span>
          <span className="block text-xs text-graphite/65">{text}</span>
        </span>
        <ChevronRight className="size-4 text-navy/45 transition-transform group-hover:translate-x-0.5 group-hover:text-navy" strokeWidth={2} />
      </Card>
    </Link>
  );
}
