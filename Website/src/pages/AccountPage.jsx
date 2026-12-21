import { useEffect, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { getOrderHistory } from "../lib/api.js";

function formatPrice(value, currency) {
  return new Intl.NumberFormat(undefined, {
    style: "currency",
    currency,
    maximumFractionDigits: currency === "JPY" ? 0 : 2,
  }).format(value);
}

export default function AccountPage({ user, sessionLoading }) {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!user) return undefined;
    let active = true;
    getOrderHistory().then(
      (accountOrders) => {
        if (active) setOrders(accountOrders);
      },
      (requestError) => {
        if (active) setError(requestError.message);
      },
    ).finally(() => {
      if (active) setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [user]);

  if (sessionLoading) {
    return <section className="wrap sec page"><p>Loading your account...</p></section>;
  }
  if (!user) return <Navigate to="/login" state={{ from: "/account" }} replace />;

  return (
    <section className="wrap sec page account-page">
      <header className="page-intro">
        <span className="eyebrow">Customer account</span>
        <h1>My orders</h1>
        <p>
          Signed in as <strong>{user.name}</strong> · Login ID: <strong>{user.loginId}</strong>
        </p>
        <Link className="account-tracking-link" to="/track">View shipment updates</Link>
      </header>

      {error && <p className="api-error" role="alert">{error}</p>}
      {loading ? (
        <p>Loading your order history...</p>
      ) : orders.length === 0 ? (
        <div className="account-empty">
          <h2>No orders yet</h2>
          <p>Order inquiries you send will be saved here for you to review.</p>
          <Link to="/#products" className="btn">Browse products</Link>
        </div>
      ) : (
        <div className="account-orders">
          {orders.map((order) => (
            <article className="account-order" key={order.id}>
              <header className="account-order-header">
                <div>
                  <span className="eyebrow">
                    {order.status === "awaiting_admin_follow_up" ? "Manual payment request" : "Order inquiry"}
                  </span>
                  <h2>{order.id}</h2>
                </div>
                <div className="account-order-total">
                  <strong>{formatPrice(order.subtotal, order.currency)}</strong>
                  <time dateTime={order.createdAt}>{new Date(order.createdAt).toLocaleString()}</time>
                </div>
              </header>
              <ul>
                {order.items.map((item, index) => (
                  <li key={`${order.id}-${index}`}>
                    <span>{item.productName} × {item.quantity}</span>
                    <strong>{formatPrice(item.unitPrice * item.quantity, order.currency)}</strong>
                  </li>
                ))}
              </ul>
              {order.status === "awaiting_admin_follow_up" && (
                <p className="account-order-note">
                  {order.paymentStatus === "paid"
                    ? "Payment confirmed."
                    : "Awaiting payment instructions from our team."}
                  {order.paymentStatus === "paid" && order.shipment && (
                    <> Shipment status: {order.shipment.status.replaceAll("_", " ")}.</>
                  )}
                </p>
              )}
              {order.message && <p className="account-order-note">Note: {order.message}</p>}
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
