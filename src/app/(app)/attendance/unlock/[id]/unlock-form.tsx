"use client";

import { useActionState } from "react";
import { LockOpen } from "lucide-react";
import { Button } from "@/components/ui";
import { unlockCheckIn, type UnlockState } from "./actions";

const INITIAL: UnlockState = { ok: false, message: null };

export function UnlockForm({ employeeId }: { employeeId: string }) {
  const [state, action, pending] = useActionState(unlockCheckIn, INITIAL);
  if (state.ok) return <p className="rounded-2xl bg-emerald/15 px-4 py-3 text-sm font-medium text-[#02664b]">{state.message}</p>;
  return (
    <form action={action} className="flex flex-col gap-2">
      <input type="hidden" name="employee" value={employeeId} />
      <Button type="submit" disabled={pending}>
        <LockOpen className="size-4" strokeWidth={2} />
        {pending ? "Allowing…" : "Allow check-in again today"}
      </Button>
      {state.message && <p className="text-xs font-medium text-[#a3202a]">{state.message}</p>}
    </form>
  );
}
