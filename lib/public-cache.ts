import { revalidateTag } from "next/cache";

export const ALL_REVIEW_PAGES_TAG = "public-review-config";
export const PUBLIC_PLANS_TAG = "public-plans";

export function reviewPageTag(slug: string) {
  return `${ALL_REVIEW_PAGES_TAG}:${slug}`;
}

// `expire: 0` drops the cached copy at once. The "max" profile would still
// serve the old copy to the first visitor after an edit.
export function refreshReviewPage(slug?: string | null) {
  if (slug) revalidateTag(reviewPageTag(slug), { expire: 0 });
}

export function refreshAllReviewPages() {
  revalidateTag(ALL_REVIEW_PAGES_TAG, { expire: 0 });
}

export function refreshPublicPlans() {
  revalidateTag(PUBLIC_PLANS_TAG, { expire: 0 });
}
