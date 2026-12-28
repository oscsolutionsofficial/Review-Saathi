import type { SupabaseClient } from "@supabase/supabase-js";

export const PLAN_FEATURE_KEYS = [
  "qr",
  "basic_reports",
  "languages",
  "private_feedback",
  "detailed_dashboard",
  "multiple_locations",
  "priority_support",
] as const;

export type PlanFeature = (typeof PLAN_FEATURE_KEYS)[number];

type PlanRow = {
  id: string;
  name: string;
  price?: number;
  duration_days?: number;
  features: Record<string, boolean> | null;
  max_scans_per_month: number;
  max_ai_drafts_per_month: number;
  max_locations: number;
};

export type SubscriptionRow = {
  start_date: string;
  end_date: string;
  status: string;
  plans: PlanRow | PlanRow[] | null;
};

export type TenantPlanAccess = {
  active: boolean;
  plan: PlanRow | null;
  startDate: string | null;
  features: Record<string, boolean>;
};

export function accessFromSubscription(subscription: SubscriptionRow | null): TenantPlanAccess {
  const plan = Array.isArray(subscription?.plans) ? subscription?.plans[0] : subscription?.plans;
  const active = Boolean(subscription && plan && subscription.end_date >= new Date().toISOString().slice(0, 10));
  if (!active || !plan || !subscription) return { active: false, plan: null, startDate: null, features: {} };
  return { active, plan, startDate: subscription.start_date, features: plan.features || {} };
}

export async function getTenantPlanAccess(admin: SupabaseClient, tenantId: string): Promise<TenantPlanAccess> {
  const { data } = await admin
    .from("subscriptions")
    .select("status,start_date,end_date,plans(id,name,features,max_scans_per_month,max_ai_drafts_per_month,max_locations)")
    .eq("tenant_id", tenantId)
    .eq("status", "active")
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  return accessFromSubscription(data as unknown as SubscriptionRow | null);
}

export function hasPlanFeature(access: TenantPlanAccess, feature: PlanFeature) {
  return access.active && access.features[feature] === true;
}
