import { NextResponse } from "next/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import { refreshReviewPage } from "@/lib/public-cache";
import { requireSuperAdmin } from "@/lib/supabase/require-super-admin";

const clientSchema = z.object({
  name: z.string().trim().min(2).max(160),
  city: z.string().trim().min(2).max(100),
  plan: z.string().trim().min(2).max(80),
  status: z.enum(["Active", "Expiring", "Disabled"]),
  owner: z.string().trim().email().max(320),
});
const createClientSchema = clientSchema.extend({ password: z.string().min(12).max(128) });

function noStore(response: NextResponse) {
  response.headers.set("Cache-Control", "private, no-store");
  return response;
}

async function refreshClientPages(adminClient: SupabaseClient, tenantId: string, tenantSlug?: string) {
  const [{ data: tenant }, { data: locations }] = await Promise.all([
    tenantSlug ? Promise.resolve({ data: { slug: tenantSlug } }) : adminClient.from("tenants").select("slug").eq("id", tenantId).maybeSingle(),
    adminClient.from("locations").select("slug").eq("tenant_id", tenantId),
  ]);
  for (const slug of new Set([tenant?.slug, ...(locations ?? []).map((item) => item.slug)])) refreshReviewPage(slug);
}

export async function GET(request: Request) {
  try { return await handleGetClients(request); }
  catch (error) {
    console.error("Admin clients request failed", error);
    return noStore(NextResponse.json({ error: "Unable to load client accounts. Please try again." }, { status: 500 }));
  }
}

async function handleGetClients(request: Request) {
  const auth = await requireSuperAdmin();
  if (auth.error) return auth.error;
  const { adminClient } = auth;

  const view = new URL(request.url).searchParams.get("view") === "archived" ? "archived" : "active";
  let query = adminClient
    .from("tenants")
    .select("id,name,status,disabled_at,deleted_at,profiles(owner_email,city),subscriptions(status,end_date,created_at,plans(name)),scans(count)");
  query = view === "archived" ? query.not("deleted_at", "is", null) : query.is("deleted_at", null);
  const { data, error } = await query.order("created_at", { ascending: false });

  if (error) return noStore(NextResponse.json({ error: "Unable to load client accounts." }, { status: 500 }));

  const clients = (data ?? []).map((tenant) => {
    const profile = Array.isArray(tenant.profiles) ? tenant.profiles[0] : tenant.profiles;
    const subscription = Array.isArray(tenant.subscriptions) ? tenant.subscriptions.find((item) => item.status === "active") ?? [...tenant.subscriptions].sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)))[0] : tenant.subscriptions;
    const plan = Array.isArray(subscription?.plans) ? subscription?.plans[0] : subscription?.plans;
    const endDate = subscription?.end_date ? new Date(`${subscription.end_date}T00:00:00`) : null;
    const daysRemaining = endDate ? Math.ceil((endDate.getTime() - Date.now()) / 86400000) : null;
    const status = tenant.status === "disabled" ? "Disabled" : daysRemaining !== null && daysRemaining <= 7 ? "Expiring" : "Active";
    return {
      id: tenant.id,
      name: tenant.name,
      city: profile?.city ?? "—",
      plan: plan?.name ?? "Unassigned",
      status,
      scans: Number((tenant.scans as unknown as Array<{ count: number }>)?.[0]?.count ?? 0),
      owner: profile?.owner_email ?? "—",
      renewal: subscription?.end_date ?? "Not set",
    };
  });
  return noStore(NextResponse.json({ clients }));
}

export async function POST(request: Request) {
  const auth = await requireSuperAdmin();
  if (auth.error) return auth.error;
  const { adminClient, user } = auth;
  const parsed = createClientSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Please provide valid client details and a temporary password of at least 12 characters." }, { status: 400 });
  const input = parsed.data;
  const { data: plan, error: planError } = await adminClient.from("plans").select("id,duration_days").eq("name", input.plan).eq("is_active", true).maybeSingle();
  if (planError || !plan) return NextResponse.json({ error: "The selected plan is not available. Please create or activate this plan first." }, { status: 400 });
  const slugPrefix = input.name.toLowerCase().replace(/[^a-z0-9]+/g, "").slice(0, 8) || "client";
  const slug = `${slugPrefix}${crypto.randomUUID().replaceAll("-", "").slice(0, 4)}`.slice(0, 12);

  const { data: authUser, error: authError } = await adminClient.auth.admin.createUser({ email: input.owner, password: input.password, email_confirm: true });
  if (authError || !authUser.user) {
    return NextResponse.json({ error: authError?.message.toLowerCase().includes("already") ? "This owner email is already registered." : process.env.NODE_ENV === "development" && authError ? `Unable to create the client login: ${authError.message}` : "Unable to create the client login." }, { status: 400 });
  }
  const startDate = new Date();
  const endDate = new Date(startDate);
  endDate.setDate(endDate.getDate() + plan.duration_days);
  const { data: createdTenantId, error: accountError } = await adminClient.rpc("create_client_account", {
    p_auth_user_id: authUser.user.id,
    p_actor_id: user.id,
    p_name: input.name,
    p_slug: slug,
    p_status: input.status === "Disabled" ? "disabled" : "active",
    p_city: input.city,
    p_owner_email: input.owner,
    p_plan_id: plan.id,
    p_start_date: startDate.toISOString().slice(0, 10),
    p_end_date: endDate.toISOString().slice(0, 10),
  });
  if (accountError || !createdTenantId) {
    const { error: cleanupError } = await adminClient.auth.admin.deleteUser(authUser.user.id);
    if (cleanupError) console.error("Failed to clean up auth user after client creation failure", cleanupError);
    return NextResponse.json({ error: process.env.NODE_ENV === "development" && accountError ? `Unable to create the client account: ${accountError.message}` : "Unable to create the client account." }, { status: 500 });
  }
  return noStore(NextResponse.json({ ok: true }, { status: 201 }));
}

export async function PATCH(request: Request) {
  const auth = await requireSuperAdmin();
  if (auth.error) return auth.error;
  const { adminClient, user } = auth;
  const body = await request.json().catch(() => null) as { id?: string; renew?: boolean } & Partial<z.infer<typeof clientSchema>> | null;
  if (!body?.id) return NextResponse.json({ error: "Client id is required." }, { status: 400 });
  if ((body as { restore?: boolean }).restore) {
    const { data, error } = await adminClient.from("tenants").update({ status: "active", disabled_at: null, deleted_at: null, updated_at: new Date().toISOString() }).eq("id", body.id).select("id,slug").maybeSingle();
    if (error || !data) return NextResponse.json({ error: "Unable to restore the client account." }, { status: 500 });
    await refreshClientPages(adminClient, body.id, data.slug);
    await adminClient.from("audit_log").insert({ actor_id: user.id, tenant_id: body.id, action: "client.restored", details: {} });
    return noStore(NextResponse.json({ ok: true }));
  }
  const parsed = clientSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Please provide valid client details." }, { status: 400 });
  const input = parsed.data;
  const devDetail = (message: string, detail?: string) => process.env.NODE_ENV === "development" && detail ? `${message}: ${detail}` : `${message}.`;

  const [{ data: before }, { data: subscriptions }, { data: locations }] = await Promise.all([
    adminClient.from("tenants").select("name,slug").eq("id", body.id).maybeSingle(),
    adminClient.from("subscriptions").select("id,status,plans(name)").eq("tenant_id", body.id).order("created_at", { ascending: false }),
    adminClient.from("locations").select("id,name,slug").eq("tenant_id", body.id),
  ]);
  if (!before) return NextResponse.json({ error: "Client account not found." }, { status: 404 });
  const activeSubscription = subscriptions?.find((item) => item.status === "active");
  const latest = activeSubscription ?? subscriptions?.[0];
  const latestPlan = Array.isArray(latest?.plans) ? latest?.plans[0] : latest?.plans as { name: string } | null | undefined;

  // Start a new plan period only for a new plan or an explicit renewal.
  // Editing the name, city, email or status must never extend the plan.
  const startNewPeriod = body.renew === true || latestPlan?.name !== input.plan;
  let plan: { id: string; duration_days: number } | null = null;
  if (startNewPeriod) {
    const { data, error } = await adminClient.from("plans").select("id,duration_days").eq("name", input.plan).eq("is_active", true).maybeSingle();
    if (error || !data) return NextResponse.json({ error: "The selected plan is not available." }, { status: 400 });
    plan = data;
  }

  const nextStatus = input.status === "Disabled" ? "disabled" : "active";
  const now = new Date();
  const { error: tenantError } = await adminClient.from("tenants").update({ name: input.name, status: nextStatus, ...(nextStatus === "disabled" ? {} : { disabled_at: null, deleted_at: null }), updated_at: now.toISOString() }).eq("id", body.id);
  if (tenantError) return NextResponse.json({ error: devDetail("Unable to update the client account", tenantError.message) }, { status: 500 });
  // The first disable starts the 90-day archive timer.
  if (nextStatus === "disabled") await adminClient.from("tenants").update({ disabled_at: now.toISOString() }).eq("id", body.id).is("disabled_at", null);
  const { error: profileError } = await adminClient.from("profiles").upsert({ tenant_id: body.id, city: input.city, owner_email: input.owner });
  if (profileError) return NextResponse.json({ error: devDetail("Unable to update the client profile", profileError.message) }, { status: 500 });

  // The public review page reads the main location, so keep it equal.
  const mainLocation = locations?.find((item) => item.slug === before.slug);
  if (mainLocation) {
    const nameFollows = locations?.length === 1 || mainLocation.name === before.name;
    const { error: locationError } = await adminClient.from("locations").update({ city: input.city, ...(nameFollows ? { name: input.name.slice(0, 120) } : {}) }).eq("id", mainLocation.id);
    if (locationError) console.error("Main location sync failed", locationError);
  }

  if (plan) {
    const endDate = new Date(now);
    endDate.setDate(endDate.getDate() + plan.duration_days);
    const period = { plan_id: plan.id, start_date: now.toISOString().slice(0, 10), end_date: endDate.toISOString().slice(0, 10), status: "active" as const };
    const { error: subscriptionError } = activeSubscription
      ? await adminClient.from("subscriptions").update(period).eq("id", activeSubscription.id)
      : await adminClient.from("subscriptions").insert({ tenant_id: body.id, ...period, created_by: user.id });
    if (subscriptionError) return NextResponse.json({ error: devDetail("Unable to update the client subscription", subscriptionError.message) }, { status: 500 });
    await adminClient.from("audit_log").insert({ actor_id: user.id, tenant_id: body.id, action: "client.plan_started", details: { plan: input.plan, end_date: period.end_date } });
  }
  for (const item of locations ?? []) refreshReviewPage(item.slug);
  refreshReviewPage(before.slug);
  await adminClient.from("audit_log").insert({ actor_id: user.id, tenant_id: body.id, action: "client.updated", details: { name: input.name } });
  return noStore(NextResponse.json({ ok: true }));
}

export async function DELETE(request: Request) {
  const auth = await requireSuperAdmin();
  if (auth.error) return auth.error;
  const { adminClient, user } = auth;
  const body = await request.json().catch(() => null) as { id?: string } | null;
  if (!body?.id) return NextResponse.json({ error: "Client id is required." }, { status: 400 });
  const { error } = await adminClient.from("tenants").update({ status: "disabled", disabled_at: new Date().toISOString(), deleted_at: null, updated_at: new Date().toISOString() }).eq("id", body.id);
  if (error) return NextResponse.json({ error: "Unable to delete the client account." }, { status: 500 });
  await refreshClientPages(adminClient, body.id);
  await adminClient.from("audit_log").insert({ actor_id: user.id, tenant_id: body.id, action: "client.disabled", details: {} });
  return noStore(NextResponse.json({ ok: true }));
}
