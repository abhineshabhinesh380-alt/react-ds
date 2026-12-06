import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import netLogo from "../assets/netflix.png";
import api from "../api";
import "./login.css";

function readResetToken(routeToken) {
  if (typeof routeToken === "string" && routeToken) return routeToken;
  try {
    return sessionStorage.getItem("stream_password_reset_token") || "";
  } catch {
    return "";
  }
}

function ResetPassword() {
  const location = useLocation();
  const navigate = useNavigate();
  const [resetToken] = useState(() => readResetToken(location.state?.resetToken));
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const hasMinimumLength = password.length >= 8;
  const hasUppercase = /[A-Z]/.test(password);
  const hasLowercase = /[a-z]/.test(password);
  const hasNumber = /\d/.test(password);

  async function savePassword(event) {
    event.preventDefault();
    setError("");
    if (!resetToken) {
      setError("Your reset session expired. Request a new verification code.");
      return;
    }
    if (!hasMinimumLength || !hasUppercase || !hasLowercase || !hasNumber || password.length > 128) {
      setError("Use 8–128 characters with at least one uppercase letter, lowercase letter, and number.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Your passwords do not match.");
      return;
    }

    setBusy(true);
    try {
      const { data } = await api.post("/api/auth/reset-password", {
        resetToken,
        newPassword: password,
      });
      try {
        sessionStorage.removeItem("stream_password_reset_token");
      } catch {
        // The server consumes the reset token even if browser storage is unavailable.
      }
      navigate("/login", {
        replace: true,
        state: { notice: data.message || "Password updated. Sign in with your new password." },
      });
    } catch (requestError) {
      setError(
        requestError.response?.data?.message ||
        requestError.message ||
        "Could not update your password. Try again."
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
      <form className="loginname" onSubmit={savePassword}>
        <div className="auth-heading">
          <h1 className="sign-in">Create a new password</h1>
          <p>Choose a strong password you have not used before.</p>
        </div>
        <label className="auth-field" htmlFor="new-password">
          <span>New password</span>
          <span className="password-input-wrap">
            <input
              id="new-password"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              minLength={8}
              maxLength={128}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="At least 8 characters"
              required
            />
            <button
              type="button"
              className="password-toggle"
              onClick={() => setShowPassword((visible) => !visible)}
              aria-label={showPassword ? "Hide password" : "Show password"}
            >
              {showPassword ? "Hide" : "Show"}
            </button>
          </span>
        </label>
        <ul className="password-requirements" aria-label="Password requirements">
          <li className={hasMinimumLength ? "met" : ""}>At least 8 characters</li>
          <li className={hasUppercase && hasLowercase ? "met" : ""}>Uppercase and lowercase letters</li>
          <li className={hasNumber ? "met" : ""}>At least one number</li>
        </ul>
        <label className="auth-field" htmlFor="confirm-password">
          <span>Confirm new password</span>
          <span className="password-input-wrap">
            <input
              id="confirm-password"
              type={showConfirmation ? "text" : "password"}
              autoComplete="new-password"
              maxLength={128}
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
              placeholder="Re-enter your new password"
              required
            />
            <button
              type="button"
              className="password-toggle"
              onClick={() => setShowConfirmation((visible) => !visible)}
              aria-label={showConfirmation ? "Hide confirmation" : "Show confirmation"}
            >
              {showConfirmation ? "Hide" : "Show"}
            </button>
          </span>
        </label>
        {error && <p className="login-error" role="alert">{error}</p>}
        <button type="submit" disabled={busy || !resetToken}>
          {busy ? "Updating password…" : "Save new password"}
        </button>
        {!resetToken && (
          <p className="login-error" role="alert">
            Your reset session is missing or expired. Request a new code to continue.
          </p>
        )}
        <p className="auth-switch"><Link to="/forgot-password">Request another code</Link></p>
      </form>
    </main>
  );
}

export default ResetPassword;
