import { CUSTOMERS } from "@/lib/customers";
import styles from "./customer-list.module.css";

export default function CustomerList() {
  const outlets = CUSTOMERS.reduce((total, customer) => total + customer.areas.length, 0);
  return (
    <section className={styles.section} id="customers">
      <div className="section-container">
        <span className="section-label">Our customers</span>
        <h2>Used by local businesses in <em>Kota.</em></h2>
        <p className={styles.lead}>{CUSTOMERS.length} businesses collect customer reviews with us at {outlets} locations.</p>
        <ul className={styles.grid}>
          {CUSTOMERS.map((customer) => (
            <li className={styles.card} key={customer.name}>
              <h3>{customer.name}</h3>
              {customer.type && <p>{customer.type}</p>}
              <p className={styles.areas}>
                {customer.areas.length > 1 && <strong>{customer.areas.length} outlets: </strong>}
                {customer.areas.join(", ")}
              </p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
