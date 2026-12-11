import Link from "next/link";
import { redirect } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { OfficeMapManager, type OfficeLocation } from "@/components/offices/office-map-manager";
import { PageHeader } from "@/components/ui";
import { can } from "@/lib/roles";
import { requireEmployee } from "@/lib/session";
import { createClient } from "@/lib/supabase/server";

export default async function OfficesPage() {
  const me = await requireEmployee();
  if (!can(me.role, "configureCompany")) redirect("/");

  const supabase = await createClient();
  const { data: offices } = await supabase
    .from("offices")
    .select("id,name,latitude,longitude,radius_m,corners")
    .order("name")
    .returns<OfficeLocation[]>();

  return (
    <div className="flex flex-col gap-5 animate-fade-up">
      <Link
        href="/admin"
        className="inline-flex w-fit items-center gap-1.5 rounded-full bg-white px-3.5 py-1.5 text-xs font-bold text-navy ring-1 ring-lavender transition-colors hover:bg-lavender/50"
      >
        <ChevronLeft className="size-3.5" strokeWidth={2.2} /> Admin
      </Link>
      <PageHeader
        eyebrow="Geofencing"
        title="Offices"
        subtitle="Draw each office as a rectangle with 4 corners. Check-in works inside it, and people are checked out about a minute after leaving."
      />
      <OfficeMapManager offices={offices ?? []} />
    </div>
  );
}
