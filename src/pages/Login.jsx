import "./login.css";
import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import netLogo from "../assets/netflix.png";
import api from "../api";
import useAuth from "../components/useAuth";

function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const { setUser } = useAuth();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const notice = location.state?.notice || "";

  async function handleLogin(event) {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      const { data } = await api.post("/api/auth/login", {
        identifier,
        password,
        rememberMe,
      });
      if (!data.user?.id) throw new Error("The sign-in response was incomplete.");
      setUser(data.user);
      const requestedPath = location.state?.from?.pathname;
      navigate(requestedPath?.startsWith("/") ? requestedPath : "/home", { replace: true });
    } catch (requestError) {
      setError(
        requestError.response?.data?.message ||
        requestError.message ||
        "Unable to sign in. Check your details and try again."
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
      <form className="loginname" onSubmit={handleLogin}>
        <div className="auth-heading">
          <h1 className="sign-in">Sign in</h1>
          <p>Enjoy the latest movies and shows, all in one place.</p>
        </div>
        <label className="auth-field" htmlFor="login-identifier">
          <span>Email or mobile number</span>
          <input
            id="login-identifier"
            type="text"
            autoComplete="username"
            value={identifier}
            onChange={(event) => setIdentifier(event.target.value)}
            placeholder="name@example.com or +919876543210"
            required
          />
        </label>
        <label className="auth-field" htmlFor="login-password">
          <span>Password</span>
          <span className="password-input-wrap">
            <input
              id="login-password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="Enter your password"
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
        <label className="remember-option">
          <input
            type="checkbox"
            checked={rememberMe}
            onChange={(event) => setRememberMe(event.target.checked)}
          />
          Remember me
        </label>
        {error && <p className="login-error" role="alert">{error}</p>}
        {notice && <p className="auth-notice" role="status">{notice}</p>}
        <button type="submit" disabled={busy}>
          {busy ? "Please wait…" : "Sign in"}
        </button>
        <div className="auth-links">
          <Link className="auth-text-button" to="/forgot-password">Forgot password?</Link>
        </div>
        <p className="auth-switch">
          New here? <Link to="/signup">Create an account</Link>
        </p>
        <p className="auth-legal">
          By continuing, you agree to our Terms of Use and Privacy Statement.
        </p>
      </form>
    </main>
  );
}

export default Login;
