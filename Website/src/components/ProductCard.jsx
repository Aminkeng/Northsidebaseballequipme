import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { currencyRates } from "../lib/data";

export default function ProductCard({ p, currency, onAddToCart }) {
  const [added, setAdded] = useState(false);
  const confirmationTimer = useRef(null);
  const formatPrice = (price) =>
    new Intl.NumberFormat(undefined, {
      style: "currency",
      currency,
      maximumFractionDigits: currency === "JPY" ? 0 : 2,
    }).format(price * currencyRates[currency]);

  useEffect(
    () => () => window.clearTimeout(confirmationTimer.current),
    [],
  );

  function handleAddToCart() {
    onAddToCart(p.id);
    setAdded(true);
    window.clearTimeout(confirmationTimer.current);
    confirmationTimer.current = window.setTimeout(() => setAdded(false), 1300);
  }

  return (
    <article className="card">
      <Link className="product-card-link" to={`/products/${p.id}`} aria-label={`View details for ${p.name}`}>
        <div className="thumb" style={{ "--h": p.hue }}>
          <img src={p.image} alt={p.imageAlt} loading="lazy" />
          <span className="product-badge">{p.badge}</span>
        </div>

        <div className="card-b">
          <div className="meta-row">
            <span className="product-brand">{p.brand}</span>
            <span className="rating">★ {p.rating}</span>
          </div>

          <h3>{p.name}</h3>
          <p className="product-detail">{p.detail}</p>

          <div className="meta-row product-stock-row">
            <span className={p.inStock === false ? "stock out-of-stock" : "stock"}>
              {p.inStock === false ? "Out of stock" : "In stock"}
            </span>
            <span className="product-category">{p.cat}</span>
          </div>

          <div className="price-wrap">
            <div className="price">{formatPrice(p.price)}</div>
            {p.oldPrice && <s>{formatPrice(p.oldPrice)}</s>}
          </div>
        </div>
      </Link>

      <div className="product-card-action">
        <button
          className={added ? "btn full add-to-cart-button added" : "btn full add-to-cart-button"}
          type="button"
          onClick={handleAddToCart}
          disabled={p.inStock === false}
        >
          {p.inStock === false ? (
            "Out of stock"
          ) : added ? (
            <>
              <svg viewBox="0 0 20 20" aria-hidden="true">
                <path d="m4 10 4 4 8-8" />
              </svg>
              Added to cart
            </>
          ) : (
            "Add to cart"
          )}
        </button>
      </div>
    </article>
  );
}
