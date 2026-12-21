import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import PasswordField from "../components/PasswordField.jsx";
import { resetPassword } from "../lib/api.js";

export default function ResetPasswordPage({ onPasswordReset }) {
  const location = useLocation();
  const navigate = useNavigate();
  const token = new URLSearchParams(location.hash.slice(1)).get("token") || "";
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [saving, setSaving] = useState(false);
  const [completed, setCompleted] = useState(
    new URLSearchParams(location.search).get("complete") === "1",
  );
  const [error, setError] = useState("");

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    if (password !== confirmation) {
      setError("The passwords do not match.");
      return;
    }

    setSaving(true);
    try {
      await resetPassword(token, password);
      setCompleted(true);
      onPasswordReset();
      navigate("/reset-password?complete=1", { replace: true });
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="wrap sec page auth-page">
      <div className="auth-card">
        <span className="eyebrow">Account recovery</span>
        {completed ? (
          <>
            <h1>Password updated</h1>
            <p>Your password has been changed. Please log in with your new password.</p>
            <Link className="btn full" to="/login">Go to log in</Link>
          </>
        ) : !token ? (
          <>
            <h1>Reset link unavailable</h1>
            <p>This reset link is missing or has already been used.</p>
            <Link className="btn full" to="/forgot-password">Request another reset link</Link>
          </>
        ) : (
          <>
            <h1>Choose a new password</h1>
            <p>Use at least 12 characters. Reset links expire after one hour.</p>
            <form className="auth-form" onSubmit={handleSubmit}>
              <PasswordField
                label="New password"
                autoComplete="new-password"
                minLength={12}
                maxLength={200}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
              />
              <PasswordField
                name="password-confirmation"
                label="Confirm new password"
                autoComplete="new-password"
                minLength={12}
                maxLength={200}
                value={confirmation}
                onChange={(event) => setConfirmation(event.target.value)}
              />
              {error && <p className="api-error" role="alert">{error}</p>}
              <button className="btn full" type="submit" disabled={saving}>
                {saving ? "Updating password..." : "Update password"}
              </button>
            </form>
          </>
        )}
      </div>
    </section>
  );
}
