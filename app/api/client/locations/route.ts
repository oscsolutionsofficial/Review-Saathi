import { NextResponse } from "next/server";
import { createSupabaseAdmin } from "@/lib/supabase/admin";
import { getClientSession } from "@/lib/supabase/client-session";
import { refreshReviewPage } from "@/lib/public-cache";
import { hasPlanFeature } from "@/lib/plan-access";

const DUPLICATE_NAME = "You already have a location with this name. Please use a different name.";
const MAX_TAG_LENGTH = 60;
const MAX_SERVICE_LENGTH = 120;

async function getClient() {
  const session = await getClientSession();
  if (session.error) return { error: session.error };
  return { ...session, admin: createSupabaseAdmin() };
}

function cleanList(value: unknown, maxLength: number) {
  if (!Array.isArray(value)) return [];
  const items = value.map((item) => String(item).trim().slice(0, maxLength)).filter(Boolean);
  return Array.from(new Set(items)).slice(0, 20);
}

export async function GET() {
  const auth = await getClient();
  if (auth.error) return auth.error;
  const { data, error } = await auth.admin
    .from("locations")
    .select(
      "id,name,slug,business_type,city,place_id,logo_url,languages,services,custom_tags,is_active,created_at",
    )
    .eq("tenant_id", auth.tenantId)
    .order("is_active", { ascending: false })
    .order("created_at");
  if (error) {
    console.error("Locations load failed", error);
    const migrationPending =
      error.code === "42703" ||
      error.code === "42P01" ||
      /business_type|locations.*does not exist/i.test(error.message || "");
    return NextResponse.json(
      {
        error: migrationPending
          ? "Locations database migration is pending. Run supabase/production_final.sql in Supabase SQL Editor, then restart the app."
          : "Unable to load locations.",
      },
      { status: 500 },
    );
  }
  let locations = data ?? [];
  if (!locations.length) {
    const [{ data: tenant }, { data: profile }] = await Promise.all([
      auth.admin
        .from("tenants")
        .select("name,slug")
        .eq("id", auth.tenantId)
        .maybeSingle(),
      auth.admin
        .from("profiles")
        .select("business_type,city,place_id,logo_url,languages,services,custom_tags,welcome_message")
        .eq("tenant_id", auth.tenantId)
        .maybeSingle(),
    ]);
    if (tenant?.slug) {
      const { error: backfillError } = await auth.admin.from("locations").insert({
        tenant_id: auth.tenantId,
        name: tenant.name || "Main location",
        slug: tenant.slug,
        business_type: profile?.business_type || "",
        city: profile?.city || "",
        place_id: profile?.place_id || null,
        logo_url: profile?.logo_url || null,
        languages: profile?.languages?.length ? profile.languages : ["English"],
        services: profile?.services || [],
        custom_tags: profile?.custom_tags || [],
        welcome_message: profile?.welcome_message || null,
      });
      if (!backfillError) {
        const { data: backfilled } = await auth.admin
          .from("locations")
          .select("id,name,slug,business_type,city,place_id,logo_url,languages,services,custom_tags,is_active,created_at")
          .eq("tenant_id", auth.tenantId)
          .order("is_active", { ascending: false })
          .order("created_at");
        locations = backfilled ?? [];
      }
    }
  }
  const { access } = auth;
  const activeCount = locations.filter((item) => item.is_active).length;
  return NextResponse.json({ tenant: auth.tenant, locations, canCreate: hasPlanFeature(access, "multiple_locations") && activeCount < Number(access.plan?.max_locations || 1), maxLocations: Number(access.plan?.max_locations || 1) });
}

export async function POST(request: Request) {
  const auth = await getClient();
  if (auth.error) return auth.error;
  const { access } = auth;
  if (!hasPlanFeature(access, "multiple_locations"))
    return NextResponse.json(
      { error: "Multiple locations are not included in your plan." },
      { status: 403 },
    );
  const body = (await request.json().catch(() => null)) as {
    name?: string;
    business_type?: string;
    city?: string;
    place_id?: string;
    logo_url?: string;
    languages?: string[];
    services?: string[];
    custom_tags?: string[];
  } | null;
  const name = String(body?.name || "")
    .trim()
    .slice(0, 120);
  if (name.length < 2)
    return NextResponse.json(
      { error: "A valid location name is required." },
      { status: 400 },
    );
  const slug = `${
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "")
      .slice(0, 12) || "location"
  }${crypto.randomUUID().replaceAll("-", "").slice(0, 8)}`.slice(0, 80);
  const { data: id, error } = await auth.admin.rpc("create_location", {
    p_tenant_id: auth.tenantId,
    p_actor_id: auth.userId,
    p_name: name,
    p_slug: slug,
    p_business_type: String(body?.business_type || "").trim().slice(0, 100),
    p_city: String(body?.city || "").trim().slice(0, 100),
    p_place_id: String(body?.place_id || "").trim().slice(0, 1000),
    p_logo_url: /^https?:\/\//i.test(String(body?.logo_url || ""))
      ? String(body?.logo_url).trim().slice(0, 1000)
      : "",
    p_languages:
      Array.isArray(body?.languages) && body.languages.length
        ? cleanList(body.languages, 30)
        : ["English"],
    p_custom_tags: cleanList(body?.custom_tags, MAX_TAG_LENGTH),
    p_services: cleanList(body?.services, MAX_SERVICE_LENGTH),
  });
  if (error) {
    if (error.message.includes("FEATURE_NOT_INCLUDED"))
      return NextResponse.json(
        { error: "Multiple locations are not included in your plan." },
        { status: 403 },
      );
    if (error.message.includes("LOCATION_LIMIT_REACHED"))
      return NextResponse.json(
        { error: "Your plan location limit is complete." },
        { status: 402 },
      );
    if (error.message.includes("LOCATION_SLUG_OR_NAME_EXISTS"))
      return NextResponse.json({ error: DUPLICATE_NAME }, { status: 409 });
    console.error("Location create failed", error);
    return NextResponse.json(
      { error: "Unable to create location." },
      { status: 500 },
    );
  }
  return NextResponse.json({ id }, { status: 201 });
}

export async function PATCH(request: Request) {
  const auth = await getClient();
  if (auth.error) return auth.error;
  const { access } = auth;
  const body = await request.json().catch(() => null) as { id?: string; slug?: string; name?: string; business_type?: string; city?: string; place_id?: string; logo_url?: string; languages?: string[]; services?: string[]; custom_tags?: string[]; is_active?: boolean } | null;
  const id = String(body?.id || "");
  if (body?.is_active === true) {
    if (!hasPlanFeature(access, "multiple_locations")) return NextResponse.json({ error: "Multiple locations are not included in your plan." }, { status: 403 });
    const { count } = await auth.admin.from("locations").select("id", { count: "exact", head: true }).eq("tenant_id", auth.tenantId).eq("is_active", true);
    if ((count ?? 0) >= Number(access.plan?.max_locations || 1)) return NextResponse.json({ error: "Your plan location limit is complete." }, { status: 402 });
    const { data: restored, error } = await auth.admin.from("locations").update({ is_active: true }).eq("id", id).eq("tenant_id", auth.tenantId).select("slug").maybeSingle();
    if (error || !restored) return NextResponse.json({ error: "Unable to restore location." }, { status: 500 });
    refreshReviewPage(restored.slug);
    return NextResponse.json({ ok: true });
  }
  const name = String(body?.name || "").trim().slice(0, 120);
  if (!id || name.length < 2) return NextResponse.json({ error: "A valid location id and name are required." }, { status: 400 });
  const { data: siblings } = await auth.admin.from("locations").select("id,name,slug").eq("tenant_id", auth.tenantId);
  const current = siblings?.find((item) => item.id === id);
  if (!current) return NextResponse.json({ error: "Location not found." }, { status: 404 });
  const details = {
    business_type: String(body?.business_type || "").trim().slice(0, 100),
    city: String(body?.city || "").trim().slice(0, 100),
    place_id: String(body?.place_id || "").trim().slice(0, 1000) || null,
    logo_url: /^https?:\/\//i.test(String(body?.logo_url || "")) ? String(body?.logo_url).trim().slice(0, 1000) : null,
    languages: Array.isArray(body?.languages) && body.languages.length ? cleanList(body.languages, 30) : ["English"],
    services: cleanList(body?.services, MAX_SERVICE_LENGTH),
    custom_tags: cleanList(body?.custom_tags, MAX_TAG_LENGTH),
  };
  const { error } = await auth.admin.from("locations").update({ name, ...details }).eq("id", id).eq("tenant_id", auth.tenantId);
  if (error) {
    if (error.code === "23505") return NextResponse.json({ error: DUPLICATE_NAME }, { status: 409 });
    console.error("Location update failed", error);
    return NextResponse.json({ error: "Unable to update location." }, { status: 500 });
  }
  // The main location is also the business profile, so keep both copies equal.
  // The business name follows only when it was the same name, or when there is
  // a single location; branch-specific names stay separate.
  if (current.slug === auth.tenant.slug) {
    const nameFollows = siblings?.length === 1 || current.name === auth.tenant.name;
    const [profileResult, tenantResult] = await Promise.all([
      auth.admin.from("profiles").update(details).eq("tenant_id", auth.tenantId),
      nameFollows && name !== auth.tenant.name
        ? auth.admin.from("tenants").update({ name }).eq("id", auth.tenantId)
        : Promise.resolve({ error: null }),
    ]);
    if (profileResult.error || tenantResult.error) console.error("Main location sync failed", profileResult.error || tenantResult.error);
  }
  refreshReviewPage(current.slug);
  return NextResponse.json({ ok: true });
}

export async function DELETE(request: Request) {
  const auth = await getClient();
  if (auth.error) return auth.error;
  const { access } = auth;
  if (!hasPlanFeature(access, "multiple_locations")) return NextResponse.json({ error: "Multiple locations are not included in your plan." }, { status: 403 });
  const body = await request.json().catch(() => null) as { id?: string } | null;
  const id = String(body?.id || "");
  if (!id) return NextResponse.json({ error: "A location id is required." }, { status: 400 });
  const { data: location } = await auth.admin
    .from("locations")
    .select("id,slug,is_active")
    .eq("id", id)
    .eq("tenant_id", auth.tenantId)
    .maybeSingle();
  if (!location) return NextResponse.json({ error: "Location not found." }, { status: 404 });
  if (!location.is_active) {
    const { error } = await auth.admin
      .from("locations")
      .delete()
      .eq("id", id)
      .eq("tenant_id", auth.tenantId);
    if (error) return NextResponse.json({ error: "Unable to permanently delete location." }, { status: 500 });
    refreshReviewPage(location.slug);
    return NextResponse.json({ ok: true, deleted: true });
  }
  const { count } = await auth.admin.from("locations").select("id", { count: "exact", head: true }).eq("tenant_id", auth.tenantId).eq("is_active", true);
  if ((count ?? 0) <= 1) return NextResponse.json({ error: "At least one active location must remain." }, { status: 400 });
  const { error } = await auth.admin.from("locations").update({ is_active: false }).eq("id", id).eq("tenant_id", auth.tenantId);
  if (error) return NextResponse.json({ error: "Unable to disable location." }, { status: 500 });
  refreshReviewPage(location.slug);
  return NextResponse.json({ ok: true });
}
