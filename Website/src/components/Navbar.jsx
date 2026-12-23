import { Link, useLocation } from "react-router-dom";
import { useEffect, useRef, useState } from "react";
import logo from "../assets/logo.png";

const links = [
  ["Home", "/"],
  ["Shop", "/#products"],
  ["About", "/about"],
  ["Services", "/services"],
  ["Shipping", "/shipping"],
  ["Track order", "/track"],
  ["FAQ", "/faq"],
  ["Contact", "/contact"],
];

const currencies = ["USD", "JPY", "EUR", "GBP"];

export default function Navbar({ currency, onCurrencyChange, cartCount, theme, onThemeToggle, user, onLogout }) {
  const [open, setOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const profileRef = useRef(null);
  const { pathname, hash } = useLocation();

  useEffect(() => {
    if (!profileOpen) return undefined;

    function closeProfile(event) {
      if (event.type === "keydown" && event.key === "Escape") {
        setProfileOpen(false);
      } else if (event.type === "pointerdown" && !profileRef.current?.contains(event.target)) {
        setProfileOpen(false);
      }
    }

    document.addEventListener("keydown", closeProfile);
    document.addEventListener("pointerdown", closeProfile);
    return () => {
      document.removeEventListener("keydown", closeProfile);
      document.removeEventListener("pointerdown", closeProfile);
    };
  }, [profileOpen]);

  return (
    <header className="nav">
      <div className="wrap nav-in">
        <Link to="/" className="logo">
          <img src={logo} alt="Northside Baseball Equipment" />
        </Link>

        <nav className={open ? "links open" : "links"}>
          {links.map(([l, h]) => {
            const active = l === "Shop"
              ? (pathname === "/" && hash === "#products") || pathname.startsWith("/products/")
              : l === "Home"
                ? pathname === "/" && hash !== "#products"
                : pathname === h;
            return (
              <Link
                key={l}
                to={h}
                className={active ? "active" : undefined}
                aria-current={active ? "page" : undefined}
                onClick={() => setOpen(false)}
              >
                {l}
              </Link>
            );
          })}
          <Link to="/#products" className="btn small" onClick={() => setOpen(false)}>
            Shop gear
          </Link>
        </nav>

        <div className="nav-tools">
          <label className="currency-control">
            <select
              aria-label="Display prices in"
              value={currency}
              onChange={(event) => onCurrencyChange(event.target.value)}
            >
              {currencies.map((code) => (
                <option key={code} value={code}>{code}</option>
              ))}
            </select>
          </label>
          <button
            className="nav-icon-button theme-toggle"
            type="button"
            aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}
            title={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}
            onClick={onThemeToggle}
          >
            {theme === "dark" ? (
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <circle cx="12" cy="12" r="4" />
                <path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42" />
              </svg>
            ) : (
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M20.2 15.4A8.4 8.4 0 0 1 8.6 3.8 8.5 8.5 0 1 0 20.2 15.4Z" />
              </svg>
            )}
          </button>
          <Link
            to="/cart"
            className="nav-icon-button cart-link"
            aria-label={`Shopping cart, ${cartCount} ${cartCount === 1 ? "item" : "items"}`}
            title="Shopping cart"
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M3 3h2l2.2 11.1a2 2 0 0 0 2 1.6h8.9a2 2 0 0 0 1.9-1.4L22 8H6" />
              <circle cx="10" cy="20" r="1.2" />
              <circle cx="18" cy="20" r="1.2" />
            </svg>
            {cartCount > 0 && <span key={cartCount} className="cart-count">{cartCount}</span>}
          </Link>
          <div className="profile-menu" ref={profileRef}>
            <button
              className="nav-icon-button profile-toggle"
              type="button"
              aria-label="Profile"
              aria-expanded={profileOpen}
              aria-controls="profile-panel"
              title="Profile"
              onClick={() => setProfileOpen((isOpen) => !isOpen)}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <circle cx="12" cy="8" r="3.5" />
                <path d="M5 21a7 7 0 0 1 14 0" />
              </svg>
            </button>
            {profileOpen && (
              <aside className="profile-panel" id="profile-panel" aria-label="Profile links">
                <h2>{user ? "Your account" : "Welcome"}</h2>
                {user ? (
                  <Link className="profile-panel-link" to="/account" onClick={() => setProfileOpen(false)}>
                    My Orders
                  </Link>
                ) : (
                  <>
                    <Link className="profile-panel-link" to="/login" onClick={() => setProfileOpen(false)}>
                      Sign in
                    </Link>
                    <Link className="profile-panel-link" to="/signup" onClick={() => setProfileOpen(false)}>
                      Create account
                    </Link>
                  </>
                )}
                <Link className="profile-panel-link" to="/faq" onClick={() => setProfileOpen(false)}>
                  Help
                </Link>
                <Link
                  className="profile-panel-link profile-cart-link"
                  to="/cart"
                  aria-label={`Shopping cart, ${cartCount} ${cartCount === 1 ? "item" : "items"}`}
                  onClick={() => setProfileOpen(false)}
                >
                  <span>Cart</span>
                  {cartCount > 0 && <span className="profile-cart-count">{cartCount}</span>}
                </Link>
                {user && (
                  <button
                    className="profile-panel-link profile-logout"
                    type="button"
                    onClick={() => {
                      setProfileOpen(false);
                      onLogout();
                    }}
                  >
                    Log out
                  </button>
                )}
              </aside>
            )}
          </div>
          <button
            className="burger"
            type="button"
            aria-label="Toggle menu"
            aria-expanded={open}
            onClick={() => setOpen(!open)}
          >
            ☰
          </button>
        </div>
      </div>
    </header>
  );
}
