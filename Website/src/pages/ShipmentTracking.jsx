import { useEffect, useMemo, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { getOrderHistory } from "../lib/api.js";

const refreshInterval = 15000;

const statusLabels = {
  label_created: "Label created",
  in_transit: "In transit",
  out_for_delivery: "Out for delivery",
  delivered: "Delivered",
  exception: "Delivery exception",
};

export default function ShipmentTracking({ user, sessionLoading }) {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [lastChecked, setLastChecked] = useState(null);
  const [search, setSearch] = useState("");

  useEffect(() => {
    if (!user) return undefined;
    let active = true;

    async function refreshOrders() {
      try {
        const latestOrders = await getOrderHistory();
        if (active) {
          setOrders(latestOrders);
          setLastChecked(new Date());
          setError("");
        }
      } catch (requestError) {
        if (active) setError(requestError.message);
      } finally {
        if (active) setLoading(false);
      }
    }

    refreshOrders();
    const timer = window.setInterval(refreshOrders, refreshInterval);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [user]);

  const paidOrders = useMemo(() => {
    const query = search.trim().toLowerCase();
    return orders.filter((order) => {
      if (order.paymentStatus !== "paid") return false;
      if (!query) return true;
      return [
        order.id,
        order.shipment?.trackingNumber,
        order.shipment?.carrier,
      ].some((value) => value?.toLowerCase().includes(query));
    });
  }, [orders, search]);

  if (sessionLoading) {
    return <section className="wrap sec page"><p>Checking your account...</p></section>;
  }
  if (!user) return <Navigate to="/login" state={{ from: "/track" }} replace />;

  return (
    <section className="wrap sec page shipment-page">
      <header className="page-intro">
        <span className="eyebrow">Order updates</span>
        <h1>Track your shipment</h1>
        <p>Shipment details appear here after our team confirms payment and adds carrier information.</p>
      </header>

      <label className="shipment-search">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="10.8" cy="10.8" r="6.8" />
          <path d="m16 16 5 5" />
        </svg>
        <input
          type="search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search by order number or tracking number"
          aria-label="Search shipments"
        />
      </label>

      <div className="shipment-refresh" role="status" aria-live="polite">
        Shipment updates refresh every 15 seconds
        {lastChecked && <> &middot; Last checked {lastChecked.toLocaleTimeString()}</>}
      </div>
      {error && <p className="api-error" role="alert">Could not refresh shipment updates: {error}</p>}

      {loading ? (
        <p className="shipment-empty">Loading your shipment updates...</p>
      ) : paidOrders.length === 0 ? (
        <div className="shipment-empty">
          <h2>{search ? "No matching shipments" : "No paid shipments yet"}</h2>
          <p>
            {search
              ? "Try another order number or tracking number."
              : "Once our team confirms your payment, your shipment status will appear here."}
          </p>
          <Link className="btn small" to="/account">View my orders</Link>
        </div>
      ) : (
        <div className="shipment-list">
          {paidOrders.map((order) => (
            <article className="shipment-card" key={order.id}>
              <header className="shipment-card-header">
                <div>
                  <span className="eyebrow">Order</span>
                  <h2>{order.id}</h2>
                </div>
                <span className={`shipment-status ${order.shipment?.status || "preparing"}`}>
                  {order.shipment ? statusLabels[order.shipment.status] : "Preparing shipment"}
                </span>
              </header>

              {order.shipment ? (
                <>
                  <dl className="shipment-details">
                    <div><dt>Carrier</dt><dd>{order.shipment.carrier}</dd></div>
                    <div><dt>Tracking number</dt><dd>{order.shipment.trackingNumber}</dd></div>
                    {order.shipment.location && (
                      <div><dt>Latest location</dt><dd>{order.shipment.location}</dd></div>
                    )}
                    {order.shipment.estimatedDelivery && (
                      <div>
                        <dt>Estimated delivery</dt>
                        <dd><time dateTime={order.shipment.estimatedDelivery}>{order.shipment.estimatedDelivery}</time></dd>
                      </div>
                    )}
                  </dl>
                  {order.shipment.message && <p className="shipment-message">{order.shipment.message}</p>}
                  {order.shipmentEvents?.length > 0 && (
                    <ol className="shipment-timeline">
                      {[...order.shipmentEvents].reverse().map((event, index) => (
                        <li key={`${event.createdAt}-${index}`}>
                          <span className="shipment-timeline-dot" aria-hidden="true" />
                          <div>
                            <strong>{statusLabels[event.status] || event.status}</strong>
                            {event.location && <span>{event.location}</span>}
                            {event.message && <p>{event.message}</p>}
                            <time dateTime={event.createdAt}>{new Date(event.createdAt).toLocaleString()}</time>
                          </div>
                        </li>
                      ))}
                    </ol>
                  )}
                  <p className="shipment-updated">
                    Carrier details last updated {new Date(order.shipment.updatedAt).toLocaleString()}
                  </p>
                </>
              ) : (
                <p className="shipment-message">Payment is confirmed. Tracking details will appear when the order ships.</p>
              )}
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
