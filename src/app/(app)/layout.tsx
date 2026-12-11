import Link from "next/link";
import { BottomNav } from "@/components/bottom-nav";
import { GeofenceWatcher } from "@/components/geofence-watcher";
import { HideOnHome } from "@/components/hide-on-home";
import { Logo } from "@/components/logo";
import { ServiceWorkerBridge } from "@/components/push-setup";
import { SetupNotice } from "@/components/setup-notice";
import { DesktopRail, Sidebar } from "@/components/sidebar";
import { TopBarActions } from "@/components/top-bar-actions";
import { getFeatureFlags, isVisible } from "@/lib/features";
import { badgeAction, can } from "@/lib/roles";
import { requireEmployee } from "@/lib/session";
import { unreadCount } from "@/lib/notifications-server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import type { OfficeArea } from "@/lib/geo";
import { createClient } from "@/lib/supabase/server";

// Every screen depends on who is signed in.
export const dynamic = "force-dynamic";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  if (!isSupabaseConfigured) return <SetupNotice />;
  const [me, flags, unread] = await Promise.all([requireEmployee(), getFeatureFlags(), unreadCount()]);
  const requestsOn = isVisible(flags, "leave", me.role) || isVisible(flags, "wfh", me.role);
  // The super-admin account approves requests but never makes them (decision-log #17).
  const hidden = [!isVisible(flags, "attendance", me.role) && "/attendance", me.role === "super_admin" && "/requests"].filter(
    (h): h is string => Boolean(h),
  );
  const watch = isVisible(flags, "attendance", me.role) ? await openOfficeSession(me.id) : null;
  const isSuperAdmin = me.role === "super_admin";
  const extras = {
    team: can(me.role, "viewTeam"),
    approvals: (requestsOn && can(me.role, "approveRequests")) || me.is_founder,
    admin: can(me.role, "manageEmployees"),
    badges: isVisible(flags, "badges", me.role) && badgeAction(me.role),
    offices: isSuperAdmin,
  };

  return (
    <div className="min-h-dvh pb-28 lg:pb-12 lg:pl-64">
      <DesktopRail
        extras={extras}
        hidden={hidden}
        unread={unread}
        user={{ name: me.full_name, designation: me.designation, photoUrl: me.photo_url }}
      />

      <HideOnHome>
        {/* Phones: menu + logo on the left. Desktop: the rail has those, so only the actions show. */}
        <header className="sticky top-0 z-10 border-b border-lavender/80 bg-arctic/90 pt-[env(safe-area-inset-top)] backdrop-blur-md">
          <div className="mx-auto flex h-14 max-w-2xl items-center justify-between gap-2 px-4 lg:max-w-4xl lg:justify-end lg:px-8">
            <div className="flex items-center gap-1.5 lg:hidden">
              <Sidebar extras={extras} />
              <Link href="/" aria-label="Home">
                <Logo />
              </Link>
            </div>
            <TopBarActions unread={unread} user={{ name: me.full_name, photoUrl: me.photo_url }} />
          </div>
        </header>
      </HideOnHome>

      <main className="mx-auto max-w-lg px-4 py-5 sm:max-w-2xl lg:max-w-4xl lg:px-8 lg:py-8">{children}</main>
      <BottomNav hidden={hidden} isSuperAdmin={isSuperAdmin} />
      {watch && <GeofenceWatcher sessionId={watch.sessionId} offices={watch.offices} />}
      <ServiceWorkerBridge />
    </div>
  );
}

/** The running office session (if any) and the office geofences, for auto check-out. */
async function openOfficeSession(employeeId: string) {
  const supabase = await createClient();
  const { data: session } = await supabase
    .from("attendance_sessions")
    .select("id")
    .eq("employee_id", employeeId)
    .eq("status", "open")
    .eq("mode", "office")
    .maybeSingle();
  if (!session) return null;
  const { data: offices } = await supabase.from("offices").select("latitude,longitude,radius_m,corners").returns<OfficeArea[]>();
  return { sessionId: session.id as string, offices: offices ?? [] };
}
