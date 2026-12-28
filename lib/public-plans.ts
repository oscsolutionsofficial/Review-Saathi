import { unstable_cache } from "next/cache";
import { getPlanPeriodLabel } from "@/lib/plan-period";
import { PUBLIC_PLANS_TAG } from "@/lib/public-cache";
import { createSupabaseAdmin } from "@/lib/supabase/admin";

export type PublicPlan = { id: string; name: string; price: number; duration_days: number; max_scans_per_month: number; max_locations: number; features: Record<string, boolean> | null };

const loadPlans = unstable_cache(
  async () => {
    const { data, error } = await createSupabaseAdmin()
      .from("plans")
      .select("id,name,price,duration_days,max_scans_per_month,max_locations,features")
      .eq("is_active", true)
      .order("price", { ascending: true });
    // Throwing keeps a failed load out of the cache.
    if (error) throw error;
    return (data || []) as PublicPlan[];
  },
  ["public-plans-v2"],
  { revalidate: 60, tags: [PUBLIC_PLANS_TAG] },
);

export async function getPublicPlans(): Promise<PublicPlan[]> {
  try {
    return await loadPlans();
  } catch {
    return [];
  }
}

/** For example "Plans start at ₹499 per year". Empty when plans cannot load. */
export function startingPrice(plans: PublicPlan[]) {
  const plan = plans.find((item) => Number(item.price) > 0);
  return plan ? `Plans start at ₹${Number(plan.price).toLocaleString("en-IN")} per ${getPlanPeriodLabel(plan.duration_days)}` : "";
}
