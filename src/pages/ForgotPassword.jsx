import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import netLogo from "../assets/netflix.png";
import api from "../api";
import "./login.css";

function isValidIdentifier(value) {
  const identifier = value.trim();
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(identifier);
}

function ForgotPassword() {
  const location = useLocation();
  const navigate = useNavigate();
  const [identifier, setIdentifier] = useState(location.state?.identifier || "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function requestCode(event) {
    event.preventDefault();
    setError("");
    if (!isValidIdentifier(identifier)) {
      setError("Enter a valid email address.");
      return;
    }

    setBusy(true);
    try {
      const { data } = await api.post("/api/auth/forgot-password", {
        identifier: identifier.trim(),
      });
      if (!data.challengeId) throw new Error("The recovery response was incomplete.");
      navigate("/verify-otp", {
        state: {
          challengeId: data.challengeId,
          purpose: "password-reset",
          identifier: identifier.trim(),
          resendAfter: data.resendAfter,
          notice: data.message,
        },
      });
    } catch (requestError) {
      setError(
        requestError.response?.data?.message ||
        requestError.message ||
        "Could not start password recovery. Try again."
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="details auth-page">
      <Link to="/home" className="auth-logo" aria-label="Stream home">
        <img src={netLogo} alt="Netflix" />
      </Link>
      <form className="loginname" onSubmit={requestCode}>
        <div className="auth-heading">
          <h1 className="sign-in">Forgot password?</h1>
          <p>
            Enter your registered email address. If it matches an account,
            we’ll send a verification code.
          </p>
        </div>
        <label className="auth-field" htmlFor="recovery-identifier">
          <span>Email address</span>
          <input
            id="recovery-identifier"
            type="email"
            inputMode="email"
            autoComplete="email"
            value={identifier}
            onChange={(event) => setIdentifier(event.target.value)}
            placeholder="name@gmail.com"
            required
          />
        </label>
        {error && <p className="login-error" role="alert">{error}</p>}
        <button type="submit" disabled={busy}>
          {busy ? "Sending code…" : "Send OTP"}
        </button>
        <p className="auth-switch"><Link to="/login">Back to sign in</Link></p>
      </form>
    </main>
  );
}

export default ForgotPassword;
