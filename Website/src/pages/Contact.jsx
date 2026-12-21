import { useState } from "react";
import { Link } from "react-router-dom";
import { submitContact } from "../lib/api.js";

export default function Contact() {
  const [sent, setSent] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event) {
    event.preventDefault();
    setSending(true);
    setError("");

    try {
      await submitContact(Object.fromEntries(new FormData(event.currentTarget)));
      setSent(true);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSending(false);
    }
  }

  return (
    <section className="wrap sec page two contact-page">
      <div className="contact-copy">
        <span className="eyebrow">Contact</span>
        <h1>Need help finding your gear?</h1>
        <p>Ask us about fit, equipment details, or an order.</p>
      </div>

      {sent ? (
        <div className="ok" role="status">
          <p>Thanks — your message was received.</p>
          <Link to="/">Return to the store</Link>
        </div>
      ) : (
        <form className="form" onSubmit={handleSubmit}>
          <label>
            Name
            <input name="name" autoComplete="name" maxLength="100" placeholder="Your name" required />
          </label>
          <label>
            Email
            <input name="email" type="email" autoComplete="email" maxLength="254" placeholder="you@example.com" required />
          </label>
          <label>
            Message
            <textarea name="message" rows="5" maxLength="3000" placeholder="How can we help?" required />
          </label>
          {error && <p className="api-error" role="alert">{error}</p>}
          <button className="btn" type="submit" disabled={sending}>
            {sending ? "Sending..." : "Send message"}
          </button>
        </form>
      )}
    </section>
  );
}
