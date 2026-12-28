import Link from "next/link";
import { GUIDES } from "@/lib/guides";
import { CONTACT_EMAIL, WHATSAPP_URL } from "@/lib/site";
import styles from "./site-footer.module.css";

export default function SiteFooter() {
  return (
    <footer className={styles.footer}>
      <div className={styles.inner}>
        <div className={styles.columns}>
          <div className={styles.about}>
            <strong>Review Saathi</strong>
            <p>A Google review QR code with drafts your customers can edit in their own language.</p>
          </div>
          <nav aria-labelledby="footer-guides">
            <p className={styles.title} id="footer-guides">Guides</p>
            <ul>{GUIDES.map((guide) => <li key={guide.slug}><Link href={`/${guide.slug}`}>{guide.link}</Link></li>)}</ul>
          </nav>
          <nav aria-labelledby="footer-product">
            <p className={styles.title} id="footer-product">Product</p>
            <ul>
              <li><Link href="/pricing">Pricing</Link></li>
              <li><Link href="/#how-it-works">How it works</Link></li>
              <li><Link href="/#faq">FAQ</Link></li>
              <li><Link href="/login">Login</Link></li>
            </ul>
          </nav>
          <div>
            <p className={styles.title}>Contact</p>
            <ul>
              <li><a href={WHATSAPP_URL} target="_blank" rel="noreferrer">WhatsApp</a></li>
              <li><a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a></li>
            </ul>
          </div>
        </div>
        <p className={styles.copyright}>© 2026 Review Saathi</p>
      </div>
    </footer>
  );
}
