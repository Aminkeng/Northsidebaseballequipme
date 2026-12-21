import { services } from "../lib/data";

export default function Services() {
  return (
    <section className="wrap sec page service-page">
      <div className="page-intro">
        <span className="eyebrow">Our services</span>
        <h1>Built for serious collectors and shops</h1>
      </div>

      <div className="grid feats service-grid">
        {services.map(([t, d]) => (
          <div key={t} className="feature-box service-box">
            <h3>{t}</h3>
            <p>{d}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
