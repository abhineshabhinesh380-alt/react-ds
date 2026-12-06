import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import netLogo from "../assets/netflix.png";
import api from "../api";
import "./login.css";

const EMPTY_CODE = Array(6).fill("");

function VerifyOtp() {
  const location = useLocation();
  const navigate = useNavigate();
  const challenge = location.state;
  const inputs = useRef([]);
  const [code, setCode] = useState(EMPTY_CODE);
  const [resendCountdown, setResendCountdown] = useState(location.state?.resendAfter || 60);
  const [expiryCountdown, setExpiryCountdown] = useState(location.state?.expiresIn || 300);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState(challenge?.notice || "");
  const isPasswordReset = challenge?.purpose === "password-reset";

  useEffect(() => {
    if (resendCountdown <= 0) return undefined;
    const timer = window.setTimeout(
      () => setResendCountdown((seconds) => Math.max(0, seconds - 1)),
      1000
    );
    return () => window.clearTimeout(timer);
  }, [resendCountdown]);

  useEffect(() => {
    if (expiryCountdown <= 0) return undefined;
    const timer = window.setTimeout(
      () => setExpiryCountdown((seconds) => Math.max(0, seconds - 1)),
      1000
    );
    return () => window.clearTimeout(timer);
  }, [expiryCountdown]);

  function updateDigit(index, value) {
    const digits = value.replace(/\D/g, "");
    if (!digits) {
      setCode((current) => current.map((digit, position) => position === index ? "" : digit));
      return;
    }
    if (digits.length > 1) {
      const pasted = digits.slice(0, 6).split("");
      setCode([...pasted, ...Array(6 - pasted.length).fill("")]);
      inputs.current[Math.min(pasted.length, 5)]?.focus();
      return;
    }
    setCode((current) => current.map((digit, position) => position === index ? digits : digit));
    if (index < 5) inputs.current[index + 1]?.focus();
  }

  function handlePaste(event, index) {
    const pasted = event.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
    if (!pasted) return;
    event.preventDefault();
    const next = [...EMPTY_CODE];
    pasted.split("").forEach((digit, offset) => {
      if (index + offset < 6) next[index + offset] = digit;
    });
    setCode(next);
    inputs.current[Math.min(index + pasted.length, 5)]?.focus();
  }

  function handleKeyDown(event, index) {
    if (event.key === "Backspace" && !code[index] && index > 0) {
      inputs.current[index - 1]?.focus();
    } else if (event.key === "ArrowLeft" && index > 0) {
      inputs.current[index - 1]?.focus();
    } else if (event.key === "ArrowRight" && index < 5) {
      inputs.current[index + 1]?.focus();
    }
  }

  async function verifyCode(event) {
    event.preventDefault();
    setError("");
    setNotice("");
    setBusy(true);
    try {
      const { data } = await api.post("/api/auth/verify-otp", {
        challengeId: challenge.challengeId,
        code: code.join(""),
      });
      if (!data.resetToken) throw new Error("The verification response was incomplete.");
      try {
        sessionStorage.setItem("stream_password_reset_token", data.resetToken);
      } catch {
        setNotice("Code verified. Continue to create your new password.");
      }
      navigate("/reset-password", {
        replace: true,
        state: { resetToken: data.resetToken },
      });
    } catch (requestError) {
      setError(
        requestError.response?.data?.message ||
        requestError.message ||
        "Could not verify this code."
      );
    } finally {
      setBusy(false);
    }
  }

  async function resendCode() {
    setError("");
    setNotice("");
    setBusy(true);
    try {
      const { data } = await api.post("/api/auth/resend-otp", {
        challengeId: challenge.challengeId,
      });
      navigate("/verify-otp", {
        replace: true,
        state: { ...challenge, challengeId: data.challengeId },
      });
      setCode(EMPTY_CODE);
      setResendCountdown(data.resendAfter || 60);
      setExpiryCountdown(data.expiresIn || 300);
      setNotice(data.message || "If an account matches those details, check its inbox.");
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Could not resend the code.");
    } finally {
      setBusy(false);
    }
  }

  if (
    !challenge?.challengeId ||
    !challenge?.identifier?.includes("@") ||
    !isPasswordReset
  ) {
    return (
      <main className="details auth-page">
        <Link to="/home" className="auth-logo" aria-label="Stream home">
          <img src={netLogo} alt="Netflix" />
        </Link>
        <section className="loginname">
          <h1 className="sign-in">Verification link expired</h1>
          <p className="auth-legal">Start again to request a new verification code.</p>
          <Link className="primary-button auth-link-button" to="/login">Return to sign in</Link>
        </section>
      </main>
    );
  }

  return (
    <main className="details auth-page">
      <Link to="/home" className="auth-logo" aria-label="Stream home">
        <img src={netLogo} alt="Netflix" />
      </Link>
      <form className="loginname" onSubmit={verifyCode}>
        <div className="auth-heading">
          <h1 className="sign-in">
            Verify your email
          </h1>
          <p>
            We sent a 6-digit code to <strong>{challenge.identifier}</strong>.
          </p>
        </div>
        <fieldset className="otp-fieldset">
          <legend>Verification code</legend>
          <div className="otp-digit-grid">
            {code.map((digit, index) => (
              <input
                key={index}
                ref={(element) => { inputs.current[index] = element; }}
                className="otp-digit"
                type="text"
                inputMode="numeric"
                autoComplete={index === 0 ? "one-time-code" : "off"}
                aria-label={`OTP digit ${index + 1}`}
                pattern="[0-9]"
                maxLength={1}
                value={digit}
                onChange={(event) => updateDigit(index, event.target.value)}
                onKeyDown={(event) => handleKeyDown(event, index)}
                onPaste={(event) => handlePaste(event, index)}
                required
              />
            ))}
          </div>
        </fieldset>
        {error && <p className="login-error" role="alert">{error}</p>}
        {notice && <p className="auth-notice" role="status">{notice}</p>}
        {expiryCountdown > 0 ? (
          <p className="auth-legal" role="status">
            Code expires in {Math.floor(expiryCountdown / 60)}:{String(expiryCountdown % 60).padStart(2, "0")}.
          </p>
        ) : (
          <p className="login-error" role="alert">
            This code has expired. Request a new one to continue.
          </p>
        )}
        <button type="submit" disabled={busy || expiryCountdown <= 0 || code.some((digit) => !digit)}>
          {busy ? "Verifying…" : "Verify code"}
        </button>
        <div className="auth-resend">
          <span>Didn’t receive a code?</span>
          <button
            type="button"
            className="auth-text-button"
            onClick={resendCode}
            disabled={busy || resendCountdown > 0}
          >
            {resendCountdown > 0 ? `Resend in ${resendCountdown}s` : "Resend code"}
          </button>
        </div>
        <p className="auth-switch">
          <Link to="/forgot-password" state={{ identifier: challenge.identifier }}>Change email</Link>
        </p>
      </form>
    </main>
  );
}

export default VerifyOtp;
