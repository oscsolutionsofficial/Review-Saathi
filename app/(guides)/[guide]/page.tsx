import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { GUIDES, GUIDES_UPDATED } from "@/lib/guides";
import { getPublicPlans, startingPrice } from "@/lib/public-plans";
import { SHARE_IMAGES, SITE_URL } from "@/lib/site";
import { breadcrumbs, ContactActions, Faqs, GuideShell, JsonLd } from "../guide-ui";
import styles from "../guide.module.css";

export const revalidate = 60;
export const dynamicParams = false;

type Props = { params: Promise<{ guide: string }> };

export function generateStaticParams() {
  return GUIDES.map((guide) => ({ guide: guide.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { guide: slug } = await params;
  const guide = GUIDES.find((item) => item.slug === slug);
  if (!guide) return {};
  const path = `/${guide.slug}`;
  return {
    title: guide.title,
    description: guide.description,
    alternates: { canonical: path },
    openGraph: { type: "article", siteName: "Review Saathi", images: SHARE_IMAGES, title: guide.title, description: guide.description, url: path },
    twitter: { card: "summary_large_image", images: SHARE_IMAGES, title: guide.title, description: guide.description },
  };
}

export default async function GuidePage({ params }: Props) {
  const { guide: slug } = await params;
  const guide = GUIDES.find((item) => item.slug === slug);
  if (!guide) return notFound();
  const price = startingPrice(await getPublicPlans());
  const url = `${SITE_URL}/${guide.slug}`;
  return (
    <GuideShell name={guide.link}>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@graph": [
            { "@type": "Article", headline: guide.title, description: guide.description, url, mainEntityOfPage: url, image: `${SITE_URL}/share-image.jpg`, datePublished: GUIDES_UPDATED, dateModified: GUIDES_UPDATED, author: { "@type": "Organization", name: "Review Saathi", url: SITE_URL }, publisher: { "@type": "Organization", name: "Review Saathi", url: SITE_URL } },
            breadcrumbs(guide.link, `/${guide.slug}`),
          ],
        }}
      />
      <h1>{guide.heading}</h1>
      <p className={styles.intro}>{guide.intro}</p>
      <ContactActions price={price} />
      {guide.sections.map((section) => (
        <section className={styles.section} key={section.heading}>
          <h2>{section.heading}</h2>
          {section.text && <p>{section.text}</p>}
          {section.steps && <ol>{section.steps.map((item) => <li key={item}>{item}</li>)}</ol>}
          {section.points && <ul>{section.points.map((item) => <li key={item}>{item}</li>)}</ul>}
          {section.table && (
            <div className={styles.tableWrap}>
              <table>
                <thead><tr>{section.table.head.map((cell, index) => <th scope="col" key={index}>{cell}</th>)}</tr></thead>
                <tbody>{section.table.rows.map(([label, ...cells]) => <tr key={label}><th scope="row">{label}</th>{cells.map((cell, index) => <td key={index}>{cell}</td>)}</tr>)}</tbody>
              </table>
            </div>
          )}
        </section>
      ))}
      <Faqs items={guide.faqs} />
      <section className={styles.cta}>
        <h2>Want a review QR code for your business?</h2>
        <p>Tell us your business type and city. We will help you choose a plan and set it up.</p>
        <ContactActions />
      </section>
      <section className={styles.section}>
        <h2>Read next</h2>
        <div className={styles.related}>
          {GUIDES.filter((item) => item.slug !== guide.slug).map((item) => <Link key={item.slug} href={`/${item.slug}`}>{item.link}</Link>)}
        </div>
      </section>
    </GuideShell>
  );
}
