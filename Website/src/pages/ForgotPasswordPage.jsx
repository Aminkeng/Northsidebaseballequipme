import { useState } from "react";
import { Link } from "react-router-dom";
import { requestPasswordReset } from "../lib/api.js";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event) {
    event.preventDefault();
    setSending(true);
    setError("");
    try {
      await requestPasswordReset(email);
      setSent(true);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSending(false);
    }
  }

  return (
    <section className="wrap sec page auth-page">
      <div className="auth-card">
        <span className="eyebrow">Account recovery</span>
        <h1>Forgot your password?</h1>
        {sent ? (
          <>
            <p role="status">
              If an account exists for <strong>{email}</strong>, reset instructions will arrive shortly.
              Check your inbox and spam folder.
            </p>
            <Link className="btn full" to="/login">Back to log in</Link>
          </>
        ) : (
          <>
            <p>Enter the email address on your account and we&apos;ll send a secure reset link.</p>
            <form className="auth-form" onSubmit={handleSubmit}>
              <label>
                Email (your login ID)
                <input
                  type="email"
                  name="email"
                  autoComplete="email"
                  maxLength="254"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  required
                />
              </label>
              {error && <p className="api-error" role="alert">{error}</p>}
              <button className="btn full" type="submit" disabled={sending}>
                {sending ? "Sending..." : "Send reset link"}
              </button>
            </form>
            <Link className="account-prompt-link" to="/login">Back to log in</Link>
          </>
        )}
      </div>
    </section>
  );
}
