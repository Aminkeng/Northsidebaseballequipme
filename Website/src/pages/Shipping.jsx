import { Link } from "react-router-dom";

const shippingSections = [
  {
    title: "Shipping Availability",
    content: (
      <p>
        Shipping availability and cost are confirmed during the order inquiry based on destination
        and package size.
      </p>
    ),
  },
  {
    title: "Shipping Methods & Times",
    content: (
      <>
        <p>Available services and estimated delivery windows are confirmed with your order:</p>
        <ul>
          <li>
            <strong>Standard shipping</strong> — Available options and estimates depend on destination.
          </li>
          <li>
            <strong>Express shipping</strong> — Offered where available and quoted before order confirmation.
          </li>
        </ul>
        <p className="shipping-note">
          Please note: delivery times are estimates and may vary depending on your country&apos;s
          customs processing.
        </p>
      </>
    ),
  },
  {
    title: "Where We Ship",
    content: (
      <p>
        Shipping destinations are confirmed when you submit an order inquiry. Contact us if you
        need help checking whether we can ship to your location.
      </p>
    ),
  },
  {
    title: "Packaging",
    content: (
      <p>
        All orders are carefully packed in sturdy, protective packaging to prevent damage during
        transit. Bats and other long equipment are boxed securely, while gloves, cleats, and apparel
        are packed to help protect their shape and finish.
      </p>
    ),
  },
  {
    title: "Tracking",
    content: (
      <p>
        Once payment is confirmed and your order ships, we&apos;ll email your tracking details.
        Sign in and visit the <Link to="/track">Track order</Link> page for status updates.
      </p>
    ),
  },
  {
    title: "Duties & Import Taxes",
    content: (
      <p>
        International shipments may be subject to customs duties and import taxes levied by your
        country. These charges are the responsibility of the buyer and are not included in our
        product prices or shipping costs unless we confirm otherwise before your order is finalized.
      </p>
    ),
  },
];

export default function Shipping() {
  return (
    <section className="wrap sec page shipping-page">
      <header className="page-intro shipping-intro">
        <span className="eyebrow">Shipping policy</span>
        <h1>Shipping &amp; Delivery</h1>
        <p>
          We ship to supported destinations. Here&apos;s everything you need to know about how
          your order gets to you.
        </p>
      </header>

      <div className="shipping-policy">
        {shippingSections.map(({ title, content }, index) => (
          <article className="shipping-policy-card" key={title}>
            <span className="shipping-policy-number">{String(index + 1).padStart(2, "0")}</span>
            <div>
              <h2>{title}</h2>
              <div className="shipping-policy-content">{content}</div>
            </div>
          </article>
        ))}
      </div>

      <aside className="shipping-help">
        <span className="eyebrow">Need a hand?</span>
        <h2>We&apos;re happy to help</h2>
        <p>If you have a delivery question, send our team your order details.</p>
        <Link to="/contact" className="btn small">Contact support</Link>
      </aside>
    </section>
  );
}
