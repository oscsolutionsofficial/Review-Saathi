import type { Metadata } from "next";
import { planFeatureLabels } from "@/lib/plan-features";
import { getPlanPeriodLabel, getPlanPeriodSuffix } from "@/lib/plan-period";
import { getPublicPlans, startingPrice } from "@/lib/public-plans";
import { SHARE_IMAGES } from "@/lib/site";
import { breadcrumbs, ContactActions, Faqs, GuideShell, JsonLd } from "../guide-ui";
import styles from "../guide.module.css";

export const revalidate = 60;

const title = "Pricing for Google Review QR Code Plans";
const description = "Compare Review Saathi plans for Indian businesses. See the price in rupees, scans, locations and features included in each plan.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/pricing" },
  openGraph: { type: "website", siteName: "Review Saathi", images: SHARE_IMAGES, title, description, url: "/pricing" },
  twitter: { card: "summary_large_image", images: SHARE_IMAGES, title, description },
};

const FAQS: [string, string][] = [
  ["What is a scan?", "One customer visit counts as one scan, even if the customer creates drafts more than once in that visit."],
  ["What happens when the scans are used up?", "New customers cannot create drafts until you renew or move to a bigger plan. Your old reports stay in your account."],
  ["How do I buy a plan?", "Message us on WhatsApp. We create your account and help you set up the first QR code. Existing clients can request a renewal from their account."],
];

export default async function PricingPage() {
  const plans = await getPublicPlans();
  return (
    <GuideShell name="Pricing">
      <JsonLd data={{ "@context": "https://schema.org", ...breadcrumbs("Pricing", "/pricing") }} />
      <h1>Google review QR code pricing</h1>
      <p className={styles.intro}>{startingPrice(plans) ? `${startingPrice(plans)}. ` : ""}Pick a plan by how many customers scan each {getPlanPeriodLabel(plans[0]?.duration_days)} and how many locations you run.</p>
      {plans.length ? (
        <div className={styles.plans}>
          {plans.map((plan) => (
            <article className={styles.plan} key={plan.id}>
              <h2>{plan.name}</h2>
              <strong>₹{Number(plan.price).toLocaleString("en-IN")}<small>{getPlanPeriodSuffix(plan.duration_days)}</small></strong>
              <ul>
                <li>{Number(plan.max_scans_per_month || 0).toLocaleString("en-IN")} scans</li>
                <li>{plan.features?.multiple_locations && plan.max_locations > 1 ? `Up to ${plan.max_locations} locations` : "1 location"}</li>
                {planFeatureLabels(plan.features).map((label) => <li key={label}>{label}</li>)}
              </ul>
            </article>
          ))}
        </div>
      ) : (
        <section className={styles.section}><p>Plans could not be loaded right now. Please ask us on WhatsApp for current prices.</p></section>
      )}
      <Faqs items={FAQS} />
      <section className={styles.cta}>
        <h2>Not sure which plan fits?</h2>
        <p>Tell us how many customers you serve in a day and we will suggest one.</p>
        <ContactActions />
      </section>
    </GuideShell>
  );
}
