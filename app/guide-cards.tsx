import Link from "next/link";
import { GUIDES } from "@/lib/guides";
import styles from "./guide-cards.module.css";

export default function GuideCards() {
  return (
    <section className={styles.section} id="guides">
      <div className="section-container">
        <span className="section-label">For your business</span>
        <h2>See how it works for <em>your type of business.</em></h2>
        <p className={styles.lead}>Short guides on where to place the QR code, what to ask customers and what to avoid.</p>
        <div className={styles.grid}>
          {GUIDES.map((guide) => (
            <Link className={styles.card} href={`/${guide.slug}`} key={guide.slug}>
              <h3>{guide.cardTitle}</h3>
              <p>{guide.cardText}</p>
              <span className={styles.more}>Read the guide <span aria-hidden="true">→</span></span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
