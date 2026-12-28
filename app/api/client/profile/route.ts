import { redirectTo } from "@/lib/redirect";
import { createSupabaseAdmin } from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { refreshReviewPage } from "@/lib/public-cache";

export async function POST(request: Request) {
  const form = await request.formData(); const supabase = await createSupabaseServerClient();
  const requestedPath = String(form.get("return_to") ?? "");
  const returnPath = /^\/client\/[a-z]+$/.test(requestedPath) ? requestedPath : "/client/dashboard";
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return redirectTo("/login");
  const admin = createSupabaseAdmin();
  const { data: member, error: memberError } = await admin.from("users").select("tenant_id,role,tenants(slug,status)").eq("id", user.id).maybeSingle();
  if (memberError) return redirectTo(`${returnPath}?error=save`);
  if (!member?.tenant_id) return redirectTo("/onboarding?error=no-tenant");
  const tenant = Array.isArray(member.tenants) ? member.tenants[0] : member.tenants;
  if (member.role !== "client" || tenant?.status !== "active") return redirectTo("/login?error=disabled");
  const name = String(form.get("name") ?? "").trim().slice(0, 120);
  const businessType = String(form.get("business_type") ?? "").trim().slice(0, 100);
  const city = String(form.get("city") ?? "").trim().slice(0, 100);
  const logoUrl = String(form.get("logo_url") ?? "").trim().slice(0, 1000);
  if (name.length < 2 || businessType.length < 2 || city.length < 2) return redirectTo(`${returnPath}?error=required`);
  const splitList = (value: FormDataEntryValue | null, fallback: string[] = []) => String(value ?? "").split(",").map(item => item.trim()).filter(Boolean).slice(0, 20);
  const languages = splitList(form.get("languages"), ["English"]);
  const services = splitList(form.get("services")).map((item) => item.slice(0, 120));
  const customTags = splitList(form.get("custom_tags")).map((item) => item.slice(0, 60));
  const details = {
    place_id: String(form.get("place_id") ?? "").trim().slice(0, 1000) || null,
    // The onboarding form has no logo field, so do not clear a saved logo.
    ...(form.has("logo_url") ? { logo_url: /^https?:\/\//i.test(logoUrl) ? logoUrl : null } : {}),
    business_type: businessType,
    city,
    languages: languages.length ? languages : ["English"],
    services,
    custom_tags: customTags,
    welcome_message: String(form.get("welcome_message") ?? "").trim().slice(0, 300) || null,
  };
  const { error: tenantError } = await admin.from("tenants").update({ name, onboarding_completed: true }).eq("id", member.tenant_id);
  if (tenantError) return redirectTo(`${returnPath}?error=save`);
  const { error: profileError } = await admin.from("profiles").upsert({ tenant_id: member.tenant_id, ...details }, { onConflict: "tenant_id" });
  if (profileError) return redirectTo(`${returnPath}?error=save`);
  if (tenant?.slug) {
    await admin
      .from("locations")
      .update({ name, ...details })
      .eq("tenant_id", member.tenant_id)
      .eq("slug", tenant.slug);
    refreshReviewPage(tenant.slug);
  }
  return redirectTo(`${returnPath}?saved=1`);
}
