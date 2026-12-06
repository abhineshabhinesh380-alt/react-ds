import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import netLogo from "../assets/netflix.png";
import api, { normalizeMovie } from "../api";
import "./login.css";

const fallbackTrendingMovies = [
  { title: "Imaikkaa Nodigal" },
  { title: "Jana Nayagan" },
  { title: "Leo" },
  { title: "Theri" },
  { title: "Master" },
];

const reasonsToJoin = [
  {
    title: "Entertainment on your TV",
    description: "Watch on smart TVs, consoles, streaming devices, and more.",
    icon: "▣",
  },
  {
    title: "Take your favourites with you",
    description: "Save shows and movies to watch offline whenever you like.",
    icon: "↓",
  },
  {
    title: "Watch anywhere",
    description: "Enjoy stories on your phone, tablet, laptop, or television.",
    icon: "➤",
  },
  {
    title: "A space for everyone",
    description: "Create separate profiles so everyone can enjoy their own picks.",
    icon: "▧",
  },
];

const faqs = [
  {
    question: "What can I watch?",
    answer: "Explore a growing library of movies and series across a range of genres.",
  },
  {
    question: "How much does a membership cost?",
    answer: "Plans start at ₹149 per month. Choose the plan that works for you on the membership page.",
  },
  {
    question: "Where can I watch?",
    answer: "Watch on supported phones, tablets, computers, and televisions wherever you have internet access.",
  },
  {
    question: "How do I cancel?",
    answer: "Manage or cancel your membership at any time from your account settings.",
  },
  {
    question: "Can I watch on more than one device?",
    answer: "Yes. The number of screens you can watch on at the same time depends on your plan.",
  },
  {
    question: "Can I create profiles for my family?",
    answer: "Yes. Create individual profiles, including kids profiles, to keep recommendations separate.",
  },
];

function SignupEmailForm({ email, onEmailChange, onSubmit, busy }) {
  return (
    <form className="signup-email-form" onSubmit={onSubmit}>
      <input
        type="email"
        autoComplete="email"
        aria-label="Email address"
        placeholder="Email address"
        value={email}
        onChange={(event) => onEmailChange(event.target.value)}
        disabled={busy}
        required
      />
      <button type="submit" disabled={busy}>
        {busy ? "Sending code…" : <>Get Started <span aria-hidden="true">›</span></>}
      </button>
    </form>
  );
}

async function fetchTrendingMovies() {
  const { data: trendingData } = await api.get("/movies", {
    params: { trending: "true", sort: "popular" },
  });
  if (Array.isArray(trendingData) && trendingData.length > 0) {
    return trendingData.map(normalizeMovie).slice(0, 10);
  }
  const { data } = await api.get("/movies", { params: { sort: "popular" } });
  if (!Array.isArray(data)) {
    throw new Error("The trending movies API returned an invalid response.");
  }
  return data.map(normalizeMovie).slice(0, 10);
}

function getTrendingErrorMessage(requestError) {
  return requestError.response?.data?.message ||
    requestError.message ||
    "Could not load trending movies.";
}

function Signup() {
  const navigate = useNavigate();
  const location = useLocation();
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [otpCode, setOtpCode] = useState("");
  const [challengeId, setChallengeId] = useState("");
  const [signupToken, setSignupToken] = useState("");
  const [resendCountdown, setResendCountdown] = useState(0);
  const [step, setStep] = useState("email");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [trendingMovies, setTrendingMovies] = useState([]);
  const [trendingLoading, setTrendingLoading] = useState(true);
  const [trendingError, setTrendingError] = useState("");
  const displayedTrendingMovies = trendingMovies.length
    ? trendingMovies
    : fallbackTrendingMovies;

  async function loadTrendingMovies() {
    setTrendingLoading(true);
    setTrendingError("");
    try {
      setTrendingMovies(await fetchTrendingMovies());
    } catch (requestError) {
      setTrendingError(getTrendingErrorMessage(requestError));
    } finally {
      setTrendingLoading(false);
    }
  }

  useEffect(() => {
    let active = true;
    fetchTrendingMovies()
      .then((movies) => {
        if (active) setTrendingMovies(movies);
      })
      .catch((requestError) => {
        if (active) setTrendingError(getTrendingErrorMessage(requestError));
      })
      .finally(() => {
        if (active) setTrendingLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (resendCountdown <= 0) return undefined;
    const timer = window.setTimeout(
      () => setResendCountdown((seconds) => Math.max(0, seconds - 1)),
      1000
    );
    return () => window.clearTimeout(timer);
  }, [resendCountdown]);

  function resetToEmailStep() {
    setStep("email");
    setOtpCode("");
    setChallengeId("");
    setSignupToken("");
    setResendCountdown(0);
    setError("");
    setNotice("");
  }

  async function continueWithEmail(event) {
    event.preventDefault();
    const normalizedEmail = email.trim().toLowerCase();
    setEmail(normalizedEmail);
    setError("");
    setNotice("");
    setBusy(true);
    try {
      const { data } = await api.post("/api/auth/signup/otp/request", {
        identifier: normalizedEmail,
      });
      if (!data.challengeId) throw new Error("Could not start email verification.");
      setChallengeId(data.challengeId);
      setOtpCode("");
      setSignupToken("");
      setResendCountdown(data.resendAfter || 60);
      setNotice(data.message || "A 6-digit verification code has been sent to your email.");
      setStep("otp");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (requestError) {
      setError(
        requestError.response?.data?.message ||
        requestError.message ||
        "Could not send the verification code."
      );
    } finally {
      setBusy(false);
    }
  }

  async function handleVerifyOtp(event) {
    event.preventDefault();
    setError("");
    setNotice("");
    const cleanedCode = otpCode.replace(/\D/g, "");
    if (cleanedCode.length !== 6) {
      setError("Enter the 6-digit verification code.");
      return;
    }
    setBusy(true);
    try {
      const { data } = await api.post("/api/auth/signup/otp/verify", {
        challengeId,
        code: cleanedCode,
      });
      if (!data.signupToken) throw new Error("Verification response was incomplete.");
      setSignupToken(data.signupToken);
      setNotice(data.message || "Email verified. Enter your details to create your account.");
      setStep("account");
    } catch (requestError) {
      setError(
        requestError.response?.data?.message ||
        requestError.message ||
        "Could not verify the code."
      );
    } finally {
      setBusy(false);
    }
  }

  async function handleResendOtp() {
    setError("");
    setNotice("");
    setBusy(true);
    try {
      const { data } = await api.post("/api/auth/signup/otp/resend", {
        challengeId,
      });
      setOtpCode("");
      setResendCountdown(data.resendAfter || 60);
      setNotice(data.message || "A new verification code has been sent to your email.");
    } catch (requestError) {
      setError(
        requestError.response?.data?.message ||
        "Could not resend the verification code."
      );
    } finally {
      setBusy(false);
    }
  }

  function handleSignup(event) {
    event.preventDefault();
    setError("");
    if (password !== confirmPassword) return;
    const trimmedName = username.trim();
    if (!trimmedName || password.length < 8) {
      setError("Enter your name and a password of at least 8 characters.");
      return;
    }
    const normalizedEmail = email.trim().toLowerCase();
    navigate("/membership", {
      replace: true,
      state: {
        planId: location.state?.planId,
        pendingSignup: {
          username: trimmedName,
          identifier: normalizedEmail,
          password,
          signupToken,
        },
      },
    });
  }

  return (
    <main className="signup-landing">
      <section className="signup-hero">
        <header className="signup-header">
          <Link to="/home" className="signup-logo" aria-label="Stream home">
            <img src={netLogo} alt="Netflix" />
          </Link>
          <div className="signup-header-actions">
            <label className="signup-language">
              <span aria-hidden="true">◎</span>
              <select aria-label="Language">
                <option value="en">English</option>
              </select>
            </label>
            <Link to="/login" className="signup-signin">Sign In</Link>
          </div>
        </header>

        <div className="signup-hero-content">
          <h1>Unlimited movies, shows, and more.</h1>
          <p className="signup-tagline">Starts at ₹149. Cancel at any time.</p>
          <p className="signup-prompt">
            Ready to watch? Enter your email to create or restart your membership.
          </p>
          {step === "email" && (
            <SignupEmailForm
              email={email}
              onEmailChange={setEmail}
              onSubmit={continueWithEmail}
              busy={busy}
            />
          )}
          {step === "otp" && (
            <form className="signup-create-form" onSubmit={handleVerifyOtp}>
              <div>
                <p className="signup-eyebrow">STEP 1 OF 2 · VERIFY EMAIL</p>
                <h2>Enter verification code</h2>
                <p className="signup-form-copy">
                  We sent a 6-digit code to <strong>{email}</strong>.
                </p>
              </div>
              <label className="auth-field" htmlFor="signup-otp">
                <span>6-digit OTP</span>
                <input
                  id="signup-otp"
                  className="otp-input"
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  placeholder="000000"
                  value={otpCode}
                  onChange={(event) => setOtpCode(event.target.value.replace(/\D/g, "").slice(0, 6))}
                  required
                />
              </label>
              {notice && <p className="auth-notice" role="status">{notice}</p>}
              {error && <p className="login-error" role="alert">{error}</p>}
              <button type="submit" disabled={busy || otpCode.length !== 6}>
                {busy ? "Verifying…" : "Verify & Continue"}
              </button>
              <div className="auth-resend">
                <button
                  type="button"
                  className="signup-back-button"
                  onClick={handleResendOtp}
                  disabled={busy || resendCountdown > 0}
                >
                  {resendCountdown > 0 ? `Resend code (${resendCountdown}s)` : "Resend code"}
                </button>
                <button type="button" className="signup-back-button" onClick={resetToEmailStep} disabled={busy}>
                  Change email
                </button>
              </div>
            </form>
          )}
          {step === "account" && (
            <form className="signup-create-form" onSubmit={handleSignup}>
              <div>
                <p className="signup-eyebrow">STEP 2 OF 2 · EMAIL VERIFIED</p>
                <h2>Create your account</h2>
                <p className="signup-form-copy">Enter your details to start your membership.</p>
              </div>
              <label className="auth-field" htmlFor="signup-name">
                <span>Your name</span>
                <input
                  id="signup-name"
                  type="text"
                  autoComplete="name"
                  maxLength={60}
                  value={username}
                  onChange={(event) => setUsername(event.target.value)}
                  placeholder="Name"
                  required
                />
              </label>
              <label className="auth-field" htmlFor="signup-email">
                <span>Verified email</span>
                <input
                  id="signup-email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  readOnly
                  required
                />
              </label>
              <label className="auth-field" htmlFor="signup-password">
                <span>Password</span>
                <input
                  id="signup-password"
                  type="password"
                  autoComplete="new-password"
                  minLength={8}
                  maxLength={128}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="At least 8 characters"
                  required
                />
              </label>
              <label className="auth-field" htmlFor="signup-confirm-password">
                <span>Confirm password</span>
                <input
                  id="signup-confirm-password"
                  type="password"
                  autoComplete="new-password"
                  minLength={8}
                  maxLength={128}
                  value={confirmPassword}
                  onChange={(event) => setConfirmPassword(event.target.value)}
                  placeholder="Re-enter your password"
                  aria-invalid={Boolean(confirmPassword && password !== confirmPassword)}
                  required
                />
              </label>
              {confirmPassword && password !== confirmPassword && (
                <p className="login-error" role="alert">Passwords do not match.</p>
              )}
              {notice && <p className="auth-notice" role="status">{notice}</p>}
              {error && <p className="login-error" role="alert">{error}</p>}
              <button type="submit" disabled={busy || password !== confirmPassword}>
                Continue to choose plan
              </button>
              <button type="button" className="signup-back-button" onClick={resetToEmailStep} disabled={busy}>
                Change email
              </button>
            </form>
          )}
          {step === "email" && error && <p className="login-error signup-error" role="alert">{error}</p>}
        </div>
      </section>

      <section className="signup-trending" aria-labelledby="signup-trending-title">
        <h2 id="signup-trending-title">Trending Now</h2>
        {trendingLoading && <p className="signup-section-state" role="status">Loading trending titles…</p>}
        {!trendingLoading && trendingError && (
          <div className="signup-section-error" role="alert">
            <p>{trendingError}</p>
            <button type="button" className="secondary-button" onClick={loadTrendingMovies}>Try again</button>
          </div>
        )}
        {!trendingLoading && !trendingError && (
          <div className="signup-trending-track">
            {displayedTrendingMovies.map((movie, index) => (
              <article className="signup-trending-card" key={movie.id || movie.title}>
                <span className="signup-trending-rank" aria-hidden="true">{index + 1}</span>
                {movie.poster || movie.backdrop
                  ? <img src={movie.poster || movie.backdrop} alt={`${movie.title} poster`} loading="lazy" />
                  : <span className="signup-trending-fallback">{movie.title}</span>}
              </article>
            ))}
          </div>
        )}
      </section>

      <section className="signup-reasons">
        <h2>More reasons to join</h2>
        <div className="signup-reasons-grid">
          {reasonsToJoin.map((reason) => (
            <article className="signup-reason-card" key={reason.title}>
              <div>
                <h3>{reason.title}</h3>
                <p>{reason.description}</p>
              </div>
              <span className="signup-reason-icon" aria-hidden="true">{reason.icon}</span>
            </article>
          ))}
        </div>
      </section>

      <section className="signup-faq" id="faq">
        <h2>Frequently Asked Questions</h2>
        <div className="signup-faq-list">
          {faqs.map((faq) => (
            <details className="signup-faq-item" key={faq.question}>
              <summary>{faq.question}<span aria-hidden="true">+</span></summary>
              <p>{faq.answer}</p>
            </details>
          ))}
        </div>
      </section>

      <section className="signup-bottom-cta">
        <p>Ready to watch? Enter your email to create or restart your membership.</p>
        {step === "email" ? (
          <SignupEmailForm
            email={email}
            onEmailChange={setEmail}
            onSubmit={continueWithEmail}
            busy={busy}
          />
        ) : (
          <button type="button" className="signup-bottom-continue" onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}>
            Continue creating your account
          </button>
        )}
      </section>

      <footer className="signup-footer">
        <p>Questions? Find answers in our frequently asked questions.</p>
        <nav className="signup-footer-links" aria-label="Footer">
          <a href="#faq">FAQ</a>
          <Link to="/home">Browse titles</Link>
          <Link to="/profile?section=account">Account</Link>
          <Link to="/membership">Membership plans</Link>
          <Link to="/movies">Movies</Link>
          <Link to="/tv-shows">TV Shows</Link>
          <Link to="/login">Sign in</Link>
          <Link to="/profile">Profiles</Link>
        </nav>
        <label className="signup-language signup-footer-language">
          <span aria-hidden="true">◎</span>
          <select aria-label="Footer language">
            <option value="en">English</option>
          </select>
        </label>
        <p className="signup-country">Netflix</p>
      </footer>
    </main>
  );
}

export default Signup;
