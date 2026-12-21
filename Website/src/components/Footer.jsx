import { Link } from "react-router-dom";

export default function Footer() {
  return (
    <footer className="foot">
      <div className="wrap foot-in">
        <div className="foot-brand">
          <div className="logo">Northside<span>baseball</span>equipme</div>
          <p>Baseball equipment and practice essentials for players at every level.</p>
        </div>

        <div>
          <h4>Navigation</h4>
          <Link to="/#products">Shop all</Link>
          <Link to="/about">About us</Link>
          <Link to="/services">Services</Link>
          <Link to="/shipping">Shipping</Link>
          <Link to="/faq">FAQ</Link>
          <Link to="/contact">Contact</Link>
        </div>

        <div>
          <h4>Categories</h4>
          <Link to="/#products">Bats</Link>
          <Link to="/#products">Gloves &amp; mitts</Link>
          <Link to="/#products">Cleats</Link>
          <Link to="/#products">Training gear</Link>
        </div>

        <div>
          <h4>Get in touch</h4>
          <p>Questions about fit, product specs, or an order? Use our contact form to reach the team.</p>
        </div>
      </div>

      <div className="wrap copy">© 2026 Northsidebaseballequipme. Built for the game.</div>
    </footer>
  );
}
