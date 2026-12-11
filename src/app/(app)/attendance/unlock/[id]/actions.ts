"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export type UnlockState = { ok: boolean; message: string | null };

// HR lets someone check in again today after the return timer ran out (decision-log #51).
// unlock_check_in() checks that the caller is HR.
export async function unlockCheckIn(_prev: UnlockState, form: FormData): Promise<UnlockState> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("unlock_check_in", { p_employee: String(form.get("employee")) });
  if (error) return { ok: false, message: error.message };
  revalidatePath("/attendance");
  return { ok: true, message: "Done. They can check in again today." };
}
