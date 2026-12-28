import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { accessFromSubscription, type SubscriptionRow } from "@/lib/plan-access";

type TenantRow = { name: string; status: string; slug: string; subscriptions: SubscriptionRow[] | null };

/**
 * Resolves the signed-in client, their business and their plan in one database
 * round trip. getClaims() verifies the token locally when the project uses
 * asymmetric signing keys and falls back to the Auth server otherwise.
 */
export async function getClientSession() {
  const supabase = await createSupabaseServerClient();
  const { data: auth } = await supabase.auth.getClaims();
  const userId = auth?.claims?.sub;
  if (!userId) return { error: NextResponse.json({ error: "Authentication required." }, { status: 401 }) };

  const { data: member, error } = await supabase
    .from("users")
    .select("tenant_id,role,tenants(name,status,slug,subscriptions(start_date,end_date,status,created_at,plans(id,name,price,duration_days,max_scans_per_month,max_ai_drafts_per_month,max_locations,features)))")
    .eq("id", userId)
    .maybeSingle();
  if (error) throw error;
  if (member?.role !== "client" || !member.tenant_id)
    return { error: NextResponse.json({ error: "Client account required." }, { status: 403 }) };

  const tenantRow = (Array.isArray(member.tenants) ? member.tenants[0] : member.tenants) as unknown as TenantRow | null;
  if (!tenantRow) return { error: NextResponse.json({ error: "Business account not found." }, { status: 404 }) };
  if (tenantRow.status !== "active")
    return { error: NextResponse.json({ error: "This business account is disabled." }, { status: 403 }) };

  const subscription = (tenantRow.subscriptions ?? []).find((item) => item.status === "active") ?? null;
  return {
    supabase,
    userId,
    email: String(auth?.claims?.email || ""),
    role: member.role as string,
    tenantId: member.tenant_id as string,
    tenant: { name: tenantRow.name, status: tenantRow.status, slug: tenantRow.slug },
    subscription,
    access: accessFromSubscription(subscription),
  };
}
