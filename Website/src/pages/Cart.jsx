import { useState } from "react";
import { Link } from "react-router-dom";
import { currencyRates } from "../lib/data";
import { submitOrderInquiry } from "../lib/api.js";

function formatPrice(price, currency) {
  return new Intl.NumberFormat(undefined, {
    style: "currency",
    currency,
    maximumFractionDigits: currency === "JPY" ? 0 : 2,
  }).format(price * currencyRates[currency]);
}

export default function Cart({
  currency,
  user,
  sessionLoading,
  items,
  quantities,
  onQuantityChange,
  onRemove,
}) {
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [submitted, setSubmitted] = useState("");
  const subtotal = items.reduce(
    (total, product) => total + product.price * quantities[product.id],
    0,
  );

  async function handleSubmit(event) {
    event.preventDefault();
    setSending(true);
    setError("");

    try {
      const { inquiryId } = await submitOrderInquiry({
        ...Object.fromEntries(new FormData(event.currentTarget)),
        currency,
        items: items.map((product) => ({
          productId: product.id,
          quantity: quantities[product.id],
        })),
      });
      setSubmitted(inquiryId);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSending(false);
    }
  }

  if (items.length === 0) {
    return (
      <section className="wrap sec page cart-page">
        <div className="cart-empty">
          <span className="cart-empty-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24">
              <path d="M3 3h2l2.2 11.1a2 2 0 0 0 2 1.6h8.9a2 2 0 0 0 1.9-1.4L22 8H6" />
              <circle cx="10" cy="20" r="1.2" />
              <circle cx="18" cy="20" r="1.2" />
            </svg>
          </span>
          <span className="eyebrow">Your cart</span>
          <h1>Your cart is empty</h1>
          <p>Browse bats, gloves, cleats, and training essentials for the season.</p>
          <Link to="/#products" className="btn">Continue shopping</Link>
        </div>
      </section>
    );
  }

  return (
    <section className="wrap sec page cart-page">
      <header className="page-intro">
        <span className="eyebrow">Your cart</span>
        <h1>Ready for your collection?</h1>
        <p>Review the items you selected and adjust quantities before placing your order.</p>
      </header>

      <div className="cart-layout">
        <div className="cart-items" aria-label="Items in your cart">
          {items.map((product) => (
            <article className="cart-item" key={product.id}>
              <div className="cart-item-thumb" style={{ "--h": product.hue }}>
                <img src={product.image} alt={product.imageAlt} loading="lazy" />
                <span>{product.cat}</span>
              </div>
              <div className="cart-item-details">
                <h2>{product.name}</h2>
                <span className="cart-item-unit-price">{formatPrice(product.price, currency)} each</span>
                <div className="cart-item-actions">
                  <div className="quantity-control" aria-label={`Quantity for ${product.name}`}>
                    <button
                      type="button"
                      aria-label={`Remove one ${product.name}`}
                      onClick={() => onQuantityChange(product.id, quantities[product.id] - 1)}
                    >
                      −
                    </button>
                    <span aria-live="polite">{quantities[product.id]}</span>
                    <button
                      type="button"
                      aria-label={`Add one ${product.name}`}
                      onClick={() => onQuantityChange(product.id, quantities[product.id] + 1)}
                    >
                      +
                    </button>
                  </div>
                  <button className="remove-item" type="button" onClick={() => onRemove(product.id)}>
                    Remove
                  </button>
                </div>
              </div>
              <strong className="cart-item-total">
                {formatPrice(product.price * quantities[product.id], currency)}
              </strong>
            </article>
          ))}
        </div>

        <aside className="cart-summary">
          <h2>Order summary</h2>
          <div className="cart-summary-row">
            <span>Subtotal</span>
            <strong>{formatPrice(subtotal, currency)}</strong>
          </div>
          <p>Shipping and any applicable taxes are calculated when your order is arranged.</p>
          {submitted ? (
            <div className="ok order-success" role="status">
              <h3>Payment request submitted successfully</h3>
              <p>
                No payment has been processed. Our team will follow up with payment instructions.
                Reference: {submitted}
              </p>
              <Link to="/account">View your order history</Link>
              <Link className="btn" to="/#products">Continue shopping</Link>
            </div>
          ) : sessionLoading ? (
            <p role="status">Checking your account...</p>
          ) : !user ? (
            <div className="account-prompt">
              <h3>Sign in before placing your order</h3>
              <p>Create an account or log in to request manual payment and keep a record of your requests.</p>
              <Link className="btn full" to="/signup" state={{ from: "/cart" }}>Create account</Link>
              <Link className="account-prompt-link" to="/login" state={{ from: "/cart" }}>Already have an account? Log in</Link>
            </div>
          ) : (
            <form className="order-inquiry-form" onSubmit={handleSubmit}>
              <h3>Request manual payment</h3>
              <p>Requesting as {user.loginId}</p>
              <label>
                Note (optional)
                <textarea name="message" rows="3" maxLength="1000" placeholder="Questions or delivery notes" />
              </label>
              {error && <p className="api-error" role="alert">{error}</p>}
              <button className="btn full" type="submit" disabled={sending}>
                {sending ? "Sending..." : "Request payment"}
              </button>
            </form>
          )}
          <Link to="/#products" className="cart-continue">Continue shopping</Link>
        </aside>
      </div>
    </section>
  );
}
