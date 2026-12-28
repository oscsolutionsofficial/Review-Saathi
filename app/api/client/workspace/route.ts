import { NextResponse } from "next/server";
import { getClientSession } from "@/lib/supabase/client-session";
import { hasPlanFeature } from "@/lib/plan-access";

const UUID_PATTERN = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

export async function GET(request: Request) {
  try {
    return await handleWorkspaceRequest(request);
  } catch (error) {
    console.error("Workspace request failed", error);
    return NextResponse.json(
      { error: "Unable to load workspace data. Please try again." },
      { status: 500 },
    );
  }
}

async function handleWorkspaceRequest(request: Request) {
  const searchParams = new URL(request.url).searchParams;
  const tab = searchParams.get("tab") || "dashboard";
  const requestedLocationId = searchParams.get("location") || "";
  const session = await getClientSession();
  if (session.error) return session.error;
  const { supabase, tenantId, tenant, subscription, access } = session;
  const { data: selectedLocation } = UUID_PATTERN.test(requestedLocationId)
    ? await supabase
        .from("locations")
        .select("id,name,business_type,city")
        .eq("id", requestedLocationId)
        .eq("tenant_id", tenantId)
        .eq("is_active", true)
        .maybeSingle()
    : { data: null };
  const locationId = selectedLocation?.id || "";
  const today = new Date().toISOString().slice(0, 10);
  if (tab === "dashboard") {
    if (!hasPlanFeature(access, "basic_reports"))
      return NextResponse.json({
        tenant,
        features: access.features,
        reportsEnabled: false,
      });
    const [
      { data: profile },
      { data: stats },
      { data: recent },
      { count: usedScans },
    ] = await Promise.all([
      locationId
        ? Promise.resolve({ data: selectedLocation })
        : supabase
            .from("profiles")
            .select("business_type,city")
            .eq("tenant_id", tenantId)
            .maybeSingle(),
      locationId
        ? Promise.resolve({ data: null })
        : supabase.rpc("get_tenant_dashboard_stats"),
      (() => {
        let query = supabase
          .from("scans")
          .select("rating,created_at")
          .eq("tenant_id", tenantId)
          .order("created_at", { ascending: false })
          .limit(5);
        if (locationId) query = query.eq("location_id", locationId);
        return query;
      })(),
      (() => {
        let query = supabase
          .from("scans")
          .select("id", { count: "exact", head: true })
          .eq("tenant_id", tenantId)
          .gte("created_at", subscription?.start_date || "1900-01-01");
        if (locationId) query = query.eq("location_id", locationId);
        return query;
      })(),
    ]);
    const dashboardStats =
      stats ??
      (await (async () => {
        const [{ count: totalScans }, { count: feedbackCount }, counts] =
          await Promise.all([
            (() => {
              let query = supabase
                .from("scans")
                .select("id", { count: "exact", head: true })
                .eq("tenant_id", tenantId);
              if (locationId) query = query.eq("location_id", locationId);
              return query;
            })(),
            (() => {
              let query = supabase
                .from("private_feedback")
                .select("id", { count: "exact", head: true })
                .eq("tenant_id", tenantId);
              if (locationId) query = query.eq("location_id", locationId);
              return query;
            })(),
            Promise.all(
              [1, 2, 3, 4, 5].map((rating) => {
                let query = supabase
                  .from("scans")
                  .select("id", { count: "exact", head: true })
                  .eq("tenant_id", tenantId)
                  .eq("rating", rating);
                if (locationId) query = query.eq("location_id", locationId);
                return query;
              }),
            ),
          ]);
        return {
          total_scans: totalScans ?? 0,
          feedback_count: feedbackCount ?? 0,
          rating_counts: counts.map((item, index) => ({
            rating: index + 1,
            count: item.count ?? 0,
          })),
        };
      })());
    const ratingCounts = Array.from(
      { length: 5 },
      (_, index) =>
        (dashboardStats?.rating_counts || []).find(
          (item: { rating: number; count: number }) =>
            item.rating === 5 - index,
        )?.count ?? 0,
    );
    const plan = Array.isArray(subscription?.plans)
      ? subscription?.plans[0]
      : subscription?.plans;
    const limit = Number(plan?.max_scans_per_month || 0);
    const expired = Boolean(
      subscription?.end_date && subscription.end_date < today,
    );
    return NextResponse.json({
      tenant,
      profile,
      locationId,
      selectedLocation,
      subscription,
      features: access.features,
      usage: {
        used: usedScans ?? 0,
        limit,
        remaining: Math.max(limit - (usedScans ?? 0), 0),
        expired,
        canScan: Boolean(
          subscription && !expired && (limit <= 0 || (usedScans ?? 0) < limit),
        ),
      },
      totalScans: dashboardStats?.total_scans ?? 0,
      feedbackCount: hasPlanFeature(access, "private_feedback")
        ? (dashboardStats?.feedback_count ?? 0)
        : 0,
      recent: recent ?? [],
      ratingCounts: hasPlanFeature(access, "detailed_dashboard")
        ? ratingCounts
        : [],
    });
  }
  if (tab === "reviews") {
    if (!hasPlanFeature(access, "basic_reports"))
      return NextResponse.json({
        tenant,
        features: access.features,
        reportsEnabled: false,
        scans: [],
        feedback: [],
        page: 1,
        pageSize: 20,
        hasMoreScans: false,
        hasMoreFeedback: false,
      });
    const page = Math.max(
      Number(new URL(request.url).searchParams.get("page") || 1),
      1,
    );
    const pageSize = Math.min(
      Math.max(Number(new URL(request.url).searchParams.get("limit") || 20), 1),
      20,
    );
    const from = (page - 1) * pageSize;
    const to = from + pageSize - 1;
    let scansQuery = supabase
      .from("scans")
      .select("rating,tags,services_used,language,copied,created_at", { count: "exact" })
      .eq("tenant_id", tenantId)
      .order("created_at", { ascending: false })
      .range(from, to);
    if (locationId) scansQuery = scansQuery.eq("location_id", locationId);
    let feedbackQuery = supabase
      .from("private_feedback")
      .select("rating,message,contact,created_at", { count: "exact" })
      .eq("tenant_id", tenantId)
      .order("created_at", { ascending: false })
      .range(from, to);
    if (locationId) feedbackQuery = feedbackQuery.eq("location_id", locationId);
    // Totals do not change while scrolling, so only the first page counts them.
    if (page > 1) {
      const [scanPage, feedbackPage] = await Promise.all([
        scansQuery,
        hasPlanFeature(access, "private_feedback")
          ? feedbackQuery
          : Promise.resolve({ data: [] }),
      ]);
      const olderScans = scanPage.data ?? [];
      const olderFeedback = feedbackPage.data ?? [];
      return NextResponse.json({
        scans: olderScans,
        feedback: olderFeedback,
        page,
        pageSize,
        hasMoreScans: olderScans.length === pageSize,
        hasMoreFeedback: olderFeedback.length === pageSize,
      });
    }
    const ratingCountQueries = [1, 2, 3, 4, 5].map((rating) => {
      let query = supabase
        .from("scans")
        .select("id", { count: "exact", head: true })
        .eq("tenant_id", tenantId)
        .eq("rating", rating);
      if (locationId) query = query.eq("location_id", locationId);
      return query;
    });
    let copiedQuery = supabase
      .from("scans")
      .select("id", { count: "exact", head: true })
      .eq("tenant_id", tenantId)
      .eq("copied", true);
    if (locationId) copiedQuery = copiedQuery.eq("location_id", locationId);
    const [scanResult, feedbackResult, ...ratingResults] = await Promise.all([
      scansQuery,
      hasPlanFeature(access, "private_feedback")
        ? feedbackQuery
        : Promise.resolve({ data: [], count: 0 }),
      ...ratingCountQueries,
      copiedQuery,
    ]);
    const scans = scanResult.data;
    const feedback = feedbackResult.data;
    const copiedResult = ratingResults.pop();
    return NextResponse.json({
      tenant,
      features: access.features,
      locationId,
      selectedLocation,
      scans: scans ?? [],
      feedback: feedback ?? [],
      totalScans: scanResult.count ?? 0,
      feedbackCount: hasPlanFeature(access, "private_feedback")
        ? feedbackResult.count ?? 0
        : 0,
      copiedCount: copiedResult?.count ?? 0,
      ratingCounts: ratingResults.map((result, index) => ({
        rating: index + 1,
        count: result.count ?? 0,
      })),
      page,
      pageSize,
      hasMoreScans: (scans ?? []).length === pageSize,
      hasMoreFeedback: (feedback ?? []).length === pageSize,
    });
  }
  if (tab === "qr") {
    if (!hasPlanFeature(access, "qr"))
      return NextResponse.json({
        tenant,
        features: access.features,
        qrEnabled: false,
      });
    const { data: profile } = await supabase
      .from("profiles")
      .select("business_type,city")
      .eq("tenant_id", tenantId)
      .maybeSingle();
    const siteUrl = (
      process.env.NEXT_PUBLIC_SITE_URL || new URL(request.url).origin
    ).replace(/\/$/, "");
    const reviewPath = tenant.slug ? `/r/${tenant.slug}` : "";
    const response = NextResponse.json({
      tenant,
      profile,
      qrEnabled: true,
      dataUrl: "",
      reviewPath,
      publicReviewUrl: reviewPath ? `${siteUrl}${reviewPath}` : "",
    });
    response.headers.set(
      "Cache-Control",
      "private, max-age=60, stale-while-revalidate=300",
    );
    return response;
  }
  if (tab === "renew") {
    const current = subscription;
    const [{ data: plans }, { data: pending }, { count: usedScans }] =
      await Promise.all([
        supabase
          .from("plans")
          .select("id,name,price,duration_days,max_scans_per_month,features")
          .eq("is_active", true)
          .order("price"),
        supabase
          .from("renewal_requests")
          .select("status,created_at,requested_plan_id")
          .eq("tenant_id", tenantId)
          .eq("status", "pending")
          .order("created_at", { ascending: false })
          .limit(1),
        supabase
          .from("scans")
          .select("id", { count: "exact", head: true })
          .eq("tenant_id", tenantId)
          .gte("created_at", current?.start_date || "1900-01-01"),
      ]);
    const currentPlan = Array.isArray(current?.plans)
      ? current?.plans[0]
      : current?.plans;
    const limit = Number(currentPlan?.max_scans_per_month || 0);
    const expired = Boolean(current?.end_date && current.end_date < today);
    return NextResponse.json({
      tenant,
      features: access.features,
      plans: plans ?? [],
      current,
      pending: pending?.[0] ?? null,
      usage: {
        used: usedScans ?? 0,
        limit,
        remaining: Math.max(limit - (usedScans ?? 0), 0),
        expired,
        canScan: Boolean(
          current && !expired && (limit <= 0 || (usedScans ?? 0) < limit),
        ),
      },
    });
  }
  if (tab === "settings") {
    return NextResponse.json({
      tenant,
      account: {
        email: session.email,
        role: session.role,
        status: tenant.status,
      },
    });
  }
  return NextResponse.json(
    { error: "Unknown workspace tab." },
    { status: 400 },
  );
}
