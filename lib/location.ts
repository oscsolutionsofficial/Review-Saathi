import type { SupabaseClient } from "@supabase/supabase-js";

const one = <T,>(value: T | T[] | null | undefined): T | null =>
  (Array.isArray(value) ? value[0] : value) ?? null;

export type PublicLocation = {
  id: string | null;
  tenant_id: string;
  name: string;
  slug: string;
  business_type?: string | null;
  city?: string | null;
  place_id?: string | null;
  logo_url?: string | null;
  languages?: string[] | null;
  services?: string[] | null;
  custom_tags?: string[] | null;
  welcome_message?: string | null;
};

export async function resolvePublicLocation(admin: SupabaseClient, slug: string) {
  const { data } = await admin
    .from("locations")
    .select("id,tenant_id,name,slug,business_type,city,place_id,logo_url,languages,services,custom_tags,welcome_message,tenants(id,name,status,slug,profiles(business_type,city,logo_url))")
    .eq("slug", slug)
    .eq("is_active", true)
    .maybeSingle();
  if (data) {
    const { tenants, ...location } = data;
    const tenantRow = one(tenants);
    if (tenantRow?.status !== "active") return null;
    const { profiles, ...tenant } = tenantRow;
    const profile = one(profiles);
    return {
      tenant,
      location: {
        ...location,
        business_type: location.business_type || profile?.business_type || "",
        city: location.city || profile?.city || "",
        logo_url: location.logo_url || profile?.logo_url || null,
      } as PublicLocation,
    };
  }

  // The main business QR keeps working from profile details when it has no
  // active location row, so printed QR codes never stop.
  const { data: legacy } = await admin
    .from("tenants")
    .select("id,name,status,slug,profiles(business_type,city,place_id,logo_url,languages,services,custom_tags,welcome_message)")
    .eq("slug", slug)
    .maybeSingle();
  if (!legacy || legacy.status !== "active") return null;
  const { profiles, ...tenant } = legacy;
  return {
    tenant,
    location: { ...one(profiles), id: null, tenant_id: tenant.id, name: tenant.name, slug: tenant.slug } as PublicLocation,
  };
}
