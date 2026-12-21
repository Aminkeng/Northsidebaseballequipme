import { useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import PasswordField from "../components/PasswordField.jsx";
import { logIn, signUp } from "../lib/api.js";

export default function AuthPage({ mode, user, onAuthenticated }) {
  const isSignup = mode === "signup";
  const location = useLocation();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [created, setCreated] = useState(false);
  const requestedDestination = location.state?.from;
  const destination =
    typeof requestedDestination === "string" &&
    requestedDestination.startsWith("/") &&
    !requestedDestination.startsWith("//")
      ? requestedDestination
      : "/";

  if (created) {
    return (
      <section className="wrap sec page auth-page">
        <div className="auth-card">
          <span className="eyebrow">Account ready</span>
          <h1>Account created successfully</h1>
          <p>You are signed in. Choose where you would like to go next.</p>
          <Link className="btn full" to={destination}>
            {destination === "/cart" ? "Return to cart" : "Go to home"}
          </Link>
          {destination !== "/" && <Link className="account-prompt-link" to="/">Go to home</Link>}
        </div>
      </section>
    );
  }
  if (user) return <Navigate to="/account" replace />;

  async function handleSubmit(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const form = Object.fromEntries(new FormData(event.currentTarget));

    try {
      const result = isSignup ? await signUp(form) : await logIn(form);
      if (isSignup) {
        setCreated(true);
        onAuthenticated(result.user);
      } else {
        onAuthenticated(result.user);
        navigate(destination === "/" ? "/account" : destination, { replace: true });
      }
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="wrap sec page auth-page">
      <div className="auth-card">
        <span className="eyebrow">{isSignup ? "Create your account" : "Welcome back"}</span>
        <h1>{isSignup ? "Save your order history" : "Log in to your account"}</h1>
        <p>
          {isSignup
            ? "Use your account to send order inquiries and keep them together in one place."
            : "Log in to see your past order inquiries and continue with your cart."}
        </p>
        <form className="auth-form" onSubmit={handleSubmit}>
          {isSignup && (
            <label>
              Full name
              <input name="name" autoComplete="name" maxLength="100" required />
            </label>
          )}
          <label>
            Email (your login ID)
            <input name="email" type="email" autoComplete="email" maxLength="254" required />
          </label>
          <PasswordField
            label="Password"
            autoComplete={isSignup ? "new-password" : "current-password"}
            minLength={12}
            maxLength={200}
          />
          {isSignup && <span className="auth-hint">Use at least 12 characters.</span>}
          {!isSignup && (
            <Link className="forgot-password-link" to="/forgot-password">
              Forgot password?
            </Link>
          )}
          {error && <p className="api-error" role="alert">{error}</p>}
          <button className="btn full" type="submit" disabled={busy}>
            {busy ? "Please wait..." : isSignup ? "Create account" : "Log in"}
          </button>
        </form>
        <p className="auth-switch">
          {isSignup ? "Already registered?" : "New to Northsidebaseballequipme?"}{" "}
          <Link
            to={isSignup ? "/login" : "/signup"}
            state={location.state}
          >
            {isSignup ? "Log in" : "Create an account"}
          </Link>
        </p>
      </div>
    </section>
  );
}
