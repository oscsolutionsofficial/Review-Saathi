import Link from "next/link";
import type { ReactNode } from "react";
import SiteFooter from "@/app/site-footer";
import { SITE_URL, WHATSAPP_URL } from "@/lib/site";
import styles from "./guide.module.css";

/** Escapes "<" so page text can never close the script tag. */
export function JsonLd({ data }: { data: object }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />;
}

export function breadcrumbs(name: string, path: string) {
  return {
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: SITE_URL },
      { "@type": "ListItem", position: 2, name, item: `${SITE_URL}${path}` },
    ],
  };
}

export function GuideShell({ name, children }: { name: string; children: ReactNode }) {
  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div className={styles.headerInner}>
          <Link className="brand" href="/">
            <span className="brand-mark" aria-hidden="true">▦</span>
            <span>Review Saathi</span>
          </Link>
          <nav className={styles.headerLinks} aria-label="Main">
            <Link className={styles.hideSmall} href="/#guides">Guides</Link>
            <Link href="/pricing">Pricing</Link>
            <Link href="/login">Login</Link>
          </nav>
        </div>
      </header>
      <main className={styles.main}>
        <nav className={styles.crumbs} aria-label="Breadcrumb">
          <Link href="/">Home</Link> / {name}
        </nav>
        {children}
      </main>
      <SiteFooter />
    </div>
  );
}

export function ContactActions({ price }: { price?: string }) {
  return (
    <div className={styles.actions}>
      <a className="btn btn-primary" href={WHATSAPP_URL} target="_blank" rel="noreferrer">Ask on WhatsApp</a>
      <Link className="btn btn-outline" href="/pricing">See pricing</Link>
      {price && <span className={styles.price}>{price}</span>}
    </div>
  );
}

export function Faqs({ items }: { items: [string, string][] }) {
  return (
    <section className={styles.section}>
      <h2>Common questions</h2>
      {items.map(([question, answer]) => (
        <div key={question}>
          <h3>{question}</h3>
          <p>{answer}</p>
        </div>
      ))}
    </section>
  );
}
