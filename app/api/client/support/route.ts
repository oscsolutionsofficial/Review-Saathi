import { NextResponse } from "next/server";
import { createSupabaseAdmin } from "@/lib/supabase/admin";
import { getClientSession } from "@/lib/supabase/client-session";
import { hasPlanFeature } from "@/lib/plan-access";

export async function GET() {
  const session = await getClientSession();
  if (session.error) return session.error;
  const { data: setting } = await createSupabaseAdmin().from("settings").select("value").eq("key", "support_whatsapp").maybeSingle();
  const number = typeof setting?.value === "object" ? String(setting?.value?.number || "") : String(setting?.value ?? "");
  return NextResponse.json({ priority: hasPlanFeature(session.access, "priority_support"), whatsapp: number.replace(/\D/g, "") });
}
