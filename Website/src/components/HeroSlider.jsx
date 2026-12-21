import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { slides } from "../lib/data";

export default function HeroSlider() {
  const [i, setI] = useState(0);

  useEffect(() => {
    const t = setInterval(() => setI((n) => (n + 1) % slides.length), 5000);
    return () => clearInterval(t);
  }, []);

  const s = slides[i];

  return (
    <section className="hero" style={{ "--h": s.hue }}>
      <div className="wrap hero-in">
        <div className="hero-copy">
          <span className="eyebrow light">The season starts here</span>
          <h1>{s.title}</h1>
          <p>{s.text}</p>
          <div className="hero-actions">
            <Link to={s.href} className="btn">
              {s.cta}
            </Link>
            <Link to="/services" className="btn secondary">
              See services
            </Link>
          </div>
        </div>

        <div className="hero-art">
          <div className="hero-scene">
            <img
              className="hero-scene-photo"
              src="/products/baseball-at-bat.jpg"
              alt="A batter getting set at home plate with the catcher ready behind him."
            />
            <span className="hero-scene-tag">
              <span className="hero-scene-live-dot" aria-hidden="true" />
              A real game moment
            </span>
            <section className="hero-fit-demo" aria-label="Bat fit quick guide">
              <span className="hero-demo-kicker">At-bat fit demo</span>
              <h2>Choose a bat for your game</h2>
              <ul>
                <li><strong>Length + weight</strong><span>Find a comfortable swing fit</span></li>
                <li><strong>League stamp</strong><span>Check your rules</span></li>
              </ul>
            </section>
            <a
              className="hero-photo-credit"
              href="https://commons.wikimedia.org/wiki/File:Up_Batter_Batter_(1279942222).jpg"
              target="_blank"
              rel="noreferrer"
            >
              Photo: Counselman Collection · Wikimedia Commons · CC BY-SA 2.0 (cropped)
            </a>
          </div>
        </div>
      </div>

      <div className="dots">
        {slides.map((_, n) => (
          <button key={n} aria-label={`Slide ${n + 1}`} className={n === i ? "on" : ""} onClick={() => setI(n)} />
        ))}
      </div>
    </section>
  );
}
