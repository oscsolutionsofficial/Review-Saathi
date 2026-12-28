import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { unstable_cache } from "next/cache";
import { createHash } from "node:crypto";
import { ALL_REVIEW_PAGES_TAG, reviewPageTag } from "@/lib/public-cache";
import { createSupabaseAdmin } from "@/lib/supabase/admin";
import ReviewForm from "./review-form";
import { getTenantPlanAccess, hasPlanFeature } from "@/lib/plan-access";
import { resolvePublicLocation } from "@/lib/location";
import { getAllowedReviewLanguages } from "@/lib/review-languages";

// Customer review forms are opened from a QR code and are not search pages.
export const metadata: Metadata = { title: "Share your feedback", robots: { index: false, follow: false } };

export default async function ReviewPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const loadReviewConfig = unstable_cache(
    async () => {
      const admin = createSupabaseAdmin();
      const resolved = await resolvePublicLocation(admin, slug);
      if (!resolved) return null;
      const access = await getTenantPlanAccess(admin, resolved.tenant.id);
      return { tenant: resolved.tenant, profile: resolved.location, access };
    },
    ["public-review-config-v2", slug],
    { revalidate: 60, tags: [ALL_REVIEW_PAGES_TAG, reviewPageTag(slug)] },
  );
  const config = await loadReviewConfig();
  const tenant = config?.tenant;
  if (!tenant || tenant.status !== "active") return notFound();
  const profile = config.profile;
  const languages = getAllowedReviewLanguages(
    profile?.languages,
    Boolean(config.access && hasPlanFeature(config.access, "languages")),
  );
  const logoUrl = profile?.logo_url
    ? `/api/public/logo?slug=${encodeURIComponent(slug)}&v=${createHash("sha256").update(profile.logo_url).digest("hex").slice(0, 12)}`
    : "";
  return (
    <ReviewForm
      slug={slug}
      businessName={profile?.name || tenant.name}
      city={profile?.city ?? ""}
      logoUrl={logoUrl}
      welcomeMessage={profile?.welcome_message ?? ""}
      languages={languages}
      services={profile?.services?.length ? profile.services : []}
      tags={
        profile?.custom_tags?.length
          ? profile.custom_tags
          : profile?.services?.length
            ? profile.services
            : [
          "Good service",
          "Friendly staff",
          "Quick response",
          "Clean place",
          "Value for money",
              ]
      }
      placeId={profile?.place_id ?? ""}
      allowPrivateFeedback={Boolean(
        config.access && hasPlanFeature(config.access, "private_feedback"),
      )}
    />
  );
}
