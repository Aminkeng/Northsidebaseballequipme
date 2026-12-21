import { useState } from "react";
import { getAdminOrders, updateAdminOrder } from "../lib/api.js";

const shipmentStatusOptions = [
  ["label_created", "Label created"],
  ["in_transit", "In transit"],
  ["out_for_delivery", "Out for delivery"],
  ["delivered", "Delivered"],
  ["exception", "Delivery exception"],
];

function draftFromOrder(order) {
  return {
    paymentStatus: order.paymentStatus || "pending",
    carrier: order.shipment?.carrier || "",
    trackingNumber: order.shipment?.trackingNumber || "",
    status: order.shipment?.status || "label_created",
    location: order.shipment?.location || "",
    message: order.shipment?.message || "",
    estimatedDelivery: order.shipment?.estimatedDelivery || "",
  };
}

export default function FulfillmentPage() {
  const [tokenInput, setTokenInput] = useState("");
  const [token, setToken] = useState("");
  const [orders, setOrders] = useState([]);
  const [drafts, setDrafts] = useState({});
  const [loading, setLoading] = useState(false);
  const [savingId, setSavingId] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function loadOrders(event) {
    event.preventDefault();
    setLoading(true);
    setError("");
    setNotice("");
    try {
      const { orders: latestOrders } = await getAdminOrders(tokenInput.trim());
      setToken(tokenInput.trim());
      setOrders(latestOrders);
      setDrafts(Object.fromEntries(latestOrders.map((order) => [order.id, draftFromOrder(order)])));
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }

  function updateDraft(orderId, field, value) {
    setDrafts((current) => ({
      ...current,
      [orderId]: { ...current[orderId], [field]: value },
    }));
  }

  async function saveOrder(event, order) {
    event.preventDefault();
    setSavingId(order.id);
    setError("");
    setNotice("");
    try {
      await updateAdminOrder(order.id, drafts[order.id], token);
      const { orders: latestOrders } = await getAdminOrders(token);
      setOrders(latestOrders);
      setDrafts(Object.fromEntries(latestOrders.map((item) => [item.id, draftFromOrder(item)])));
      setNotice(`Order ${order.id} updated. The customer will see the change shortly.`);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSavingId("");
    }
  }

  return (
    <section className="wrap sec page fulfillment-page">
      <header className="page-intro">
        <span className="eyebrow">Staff tools</span>
        <h1>Shipment fulfillment</h1>
        <p>Confirm payment and publish verified carrier updates to the customer's account.</p>
      </header>

      {!token ? (
        <form className="fulfillment-access" onSubmit={loadOrders}>
          <label>
            Shipment administrator token
            <input
              type="password"
              autoComplete="off"
              value={tokenInput}
              onChange={(event) => setTokenInput(event.target.value)}
              required
            />
          </label>
          {error && <p className="api-error" role="alert">{error}</p>}
          <button className="btn" type="submit" disabled={loading}>
            {loading ? "Loading orders..." : "Open fulfillment"}
          </button>
        </form>
      ) : (
        <>
          <div className="fulfillment-toolbar">
            <p>Confirm payment now; add carrier details later when the order ships.</p>
            <button
              className="btn small secondary"
              type="button"
              onClick={() => {
                setToken("");
                setTokenInput("");
              }}
            >
              Lock fulfillment
            </button>
          </div>
          {error && <p className="api-error" role="alert">{error}</p>}
          {notice && <p className="ok" role="status">{notice}</p>}
          {orders.length === 0 ? (
            <div className="shipment-empty"><h2>No payment requests yet</h2></div>
          ) : (
            <div className="fulfillment-orders">
              {orders.map((order) => {
                const draft = drafts[order.id] || draftFromOrder(order);
                return (
                  <article className="fulfillment-card" key={order.id}>
                    <header className="fulfillment-order-header">
                      <div>
                        <span className="eyebrow">Order inquiry</span>
                        <h2>{order.id}</h2>
                        <p>{order.name} · {order.email}</p>
                      </div>
                      <time dateTime={order.createdAt}>{new Date(order.createdAt).toLocaleString()}</time>
                    </header>
                    <form onSubmit={(event) => saveOrder(event, order)}>
                      <label>
                        Payment confirmation
                        <select
                          value={draft.paymentStatus}
                          onChange={(event) => updateDraft(order.id, "paymentStatus", event.target.value)}
                        >
                          <option value="pending" disabled={order.paymentStatus === "paid"}>
                            Awaiting payment
                          </option>
                          <option value="paid">Payment confirmed</option>
                        </select>
                      </label>
                      {draft.paymentStatus === "paid" && (
                        <div className="fulfillment-shipment-fields">
                          <label>
                            Carrier
                            <input
                              value={draft.carrier}
                              onChange={(event) => updateDraft(order.id, "carrier", event.target.value)}
                              maxLength="100"
                            />
                          </label>
                          <label>
                            Tracking number
                            <input
                              value={draft.trackingNumber}
                              onChange={(event) => updateDraft(order.id, "trackingNumber", event.target.value)}
                              maxLength="100"
                            />
                          </label>
                          <label>
                            Shipment status
                            <select
                              value={draft.status}
                              onChange={(event) => updateDraft(order.id, "status", event.target.value)}
                            >
                              {shipmentStatusOptions.map(([value, label]) => (
                                <option key={value} value={value}>{label}</option>
                              ))}
                            </select>
                          </label>
                          <label>
                            Latest location (optional)
                            <input
                              value={draft.location}
                              onChange={(event) => updateDraft(order.id, "location", event.target.value)}
                              maxLength="120"
                            />
                          </label>
                          <label>
                            Estimated delivery (optional)
                            <input
                              type="date"
                              value={draft.estimatedDelivery}
                              onChange={(event) => updateDraft(order.id, "estimatedDelivery", event.target.value)}
                            />
                          </label>
                          <label className="fulfillment-message">
                            Update for the customer (optional)
                            <textarea
                              value={draft.message}
                              onChange={(event) => updateDraft(order.id, "message", event.target.value)}
                              maxLength="1000"
                              rows="3"
                            />
                          </label>
                        </div>
                      )}
                      <button className="btn small" type="submit" disabled={savingId === order.id}>
                        {savingId === order.id ? "Saving..." : "Save order update"}
                      </button>
                    </form>
                  </article>
                );
              })}
            </div>
          )}
        </>
      )}
    </section>
  );
}
