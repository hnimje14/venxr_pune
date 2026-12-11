"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { MapPin, ShieldCheck } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { formatDate } from "@/lib/format";
import { Button, Card, Chip } from "./ui";

const POINTS = [
  "Your location is read when you tap Check in or Check out.",
  "While you're checked in at the office and the app is open, it also checks where you are, so it can check you out automatically about a minute after you leave the office area. Nothing is read while the app is closed.",
  "We save only the check-in and check-out points (latitude, longitude, accuracy) with the time.",
  "HR and the managers above you can see it. It's never shared outside Venxr.",
  "You can withdraw consent any time from Me. You then can't check in until you allow it again.",
];

/** Bottom sheet shown before the first location read (AC-M1-04). */
export function LocationConsentSheet({ onAllowed, onClose }: { onAllowed: (at: string) => void; onClose: () => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function allow() {
    setBusy(true);
    setError(null);
    const { data, error: rpcError } = await createClient().rpc("give_location_consent");
    setBusy(false);
    if (rpcError || !data) return setError("Couldn't save your choice. Check your connection and try again.");
    onAllowed(data as string);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-navy/45 backdrop-blur-[2px] sm:items-center sm:p-4" role="dialog" aria-modal="true" aria-labelledby="consent-title">
      <div className="w-full max-w-lg rounded-t-[2rem] bg-white p-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))] shadow-2xl sm:rounded-[2rem] sm:pb-6">
        <span className="mb-3 flex size-12 items-center justify-center rounded-2xl bg-lavender/80 text-navy">
          <MapPin className="size-6" strokeWidth={2} />
        </span>
        <h2 id="consent-title" className="text-xl font-bold">
          Use your location for attendance?
        </h2>
        <ul className="mt-3.5 flex flex-col gap-2.5 text-sm leading-relaxed text-graphite/85">
          {POINTS.map((p) => (
            <li key={p} className="flex gap-2.5">
              <ShieldCheck className="mt-0.5 size-4 shrink-0 text-navy" strokeWidth={2} />
              <span>{p}</span>
            </li>
          ))}
        </ul>
        {error && <p role="alert" className="mt-3 rounded-2xl bg-coral/20 px-4 py-3 text-xs font-medium text-[#a3202a]">{error}</p>}
        <div className="mt-5 grid gap-2.5 sm:grid-cols-2">
          <Button variant="secondary" onClick={onClose} disabled={busy} className="order-2 sm:order-1">
            Not now
          </Button>
          <Button onClick={allow} disabled={busy} className="order-1 sm:order-2">
            {busy ? "Saving…" : "Allow location"}
          </Button>
        </div>
      </div>
    </div>
  );
}

/** Consent status on the Me page, with review / withdraw. */
export function LocationConsentCard({ consentAt }: { consentAt: string | null }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  async function withdraw() {
    if (!confirm("Withdraw location consent? You won't be able to check in until you allow it again.")) return;
    setBusy(true);
    await createClient().rpc("withdraw_location_consent");
    setBusy(false);
    router.refresh();
  }

  return (
    <Card>
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-sm font-bold">Location privacy</h2>
        <Chip tone={consentAt ? "success" : "neutral"} dot>
          {consentAt ? "Allowed" : "Not allowed"}
        </Chip>
      </div>
      <p className="mt-2 text-xs leading-relaxed text-graphite/65">
        {consentAt
          ? `Allowed on ${formatDate(consentAt)}. Location is read when you check in or out, and while you're checked in at the office with the app open (for automatic check-out). Never while the app is closed.`
          : "You'll be asked for location permission the first time you check in."}
      </p>
      <div className="mt-4">
        {consentAt ? (
          <Button variant="secondary" className="w-full" onClick={withdraw} disabled={busy}>
            {busy ? "Withdrawing…" : "Withdraw consent"}
          </Button>
        ) : (
          <Button variant="secondary" className="w-full" onClick={() => setOpen(true)}>
            Review and allow
          </Button>
        )}
      </div>
      {open && (
        <LocationConsentSheet
          onClose={() => setOpen(false)}
          onAllowed={() => {
            setOpen(false);
            router.refresh();
          }}
        />
      )}
    </Card>
  );
}
