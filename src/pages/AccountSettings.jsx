import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../api";
import useAuth from "../components/useAuth";
import "./home.css";

function AccountSettings() {
  const { user, setUser } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState(user?.username || "");
  const [contact, setContact] = useState("");
  const [challengeId, setChallengeId] = useState("");
  const [code, setCode] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  if (!user) {
    return (
      <section className="content-page">
        <div className="page-heading"><div><p className="eyebrow">YOUR ACCOUNT</p><h2>Account settings</h2></div></div>
        <p className="catalog-state">Sign in to manage your account.</p>
        <Link to="/login" className="primary-button">Sign in</Link>
      </section>
    );
  }

  async function saveName(event) {
    event.preventDefault();
    setError("");
    setNotice("");
    setBusy(true);
    try {
      const username = name.trim() || user.username;
      const { data } = await api.patch("/api/auth/account", { username });
      setUser(data.user);
      setName(username);
      setNotice("Your account name has been updated.");
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Could not update your account name.");
    } finally {
      setBusy(false);
    }
  }

  async function requestContactCode(event) {
    event.preventDefault();
    setError("");
    setNotice("");
    setBusy(true);
    try {
      const { data } = await api.post("/api/auth/contact/otp/request", { identifier: contact });
      setChallengeId(data.challengeId);
      setNotice("A verification code has been sent to your new contact.");
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Could not send a verification code.");
    } finally {
      setBusy(false);
    }
  }

  async function verifyContact(event) {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      const { data } = await api.post("/api/auth/contact/otp/verify", {
        challengeId,
        code,
      });
      setUser(data.user);
      setContact("");
      setCode("");
      setChallengeId("");
      setNotice("Your verified contact information has been updated.");
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Could not verify this contact.");
    } finally {
      setBusy(false);
    }
  }

  async function changePassword(event) {
    event.preventDefault();
    setError("");
    setNotice("");
    setBusy(true);
    try {
      await api.post("/api/auth/password", { currentPassword, newPassword });
      setUser(null);
      navigate("/login", { replace: true });
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Could not update your password.");
    } finally {
      setBusy(false);
    }
  }

  async function signOutAll() {
    setError("");
    setBusy(true);
    try {
      await api.post("/api/auth/sessions/logout-all");
      setUser(null);
      navigate("/login", { replace: true });
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Could not sign out all devices.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="content-page account-page">
      <div className="page-heading">
        <div><p className="eyebrow">YOUR ACCOUNT</p><h2>Account settings</h2></div>
        <div className="profile-account-links">
          <Link to="/profile">Manage profiles</Link>
          <Link to="/membership">Membership</Link>
          <Link to="/payment-methods">Payment methods</Link>
        </div>
      </div>

      {error && <p className="login-error account-message" role="alert">{error}</p>}
      {notice && <p className="auth-notice account-message" role="status">{notice}</p>}

      <div className="account-settings-grid">
        <form className="profile-management-card" onSubmit={saveName}>
          <span className="eyebrow">PERSONAL INFORMATION</span>
          <h3>Account details</h3>
          <label className="account-field">
            Profile name
            <input value={name || user.username} onChange={(event) => setName(event.target.value)} maxLength={60} required />
          </label>
          <label className="account-field">
            Registered email
            <input value={user.email || "Not set"} readOnly />
          </label>
          <label className="account-field">
            Registered mobile
            <input value={user.phone || "Not set"} readOnly />
          </label>
          <button type="submit" className="primary-button" disabled={busy}>{busy ? "Saving…" : "Save account"}</button>
        </form>

        <section className="profile-management-card">
          <span className="eyebrow">EMAIL</span>
          <h3>Update contact information</h3>
          <p className="account-help">Your new email address must be verified before it replaces your current sign-in.</p>
          {!challengeId ? (
            <form onSubmit={requestContactCode}>
              <label className="account-field">
                New email address
                <input type="email" value={contact} onChange={(event) => setContact(event.target.value)} placeholder="name@example.com" required />
              </label>
              <button type="submit" className="secondary-button" disabled={busy}>{busy ? "Sending…" : "Send verification code"}</button>
            </form>
          ) : (
            <form onSubmit={verifyContact}>
              <label className="account-field">
                6-digit verification code
                <input inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={code} onChange={(event) => setCode(event.target.value.replace(/\D/g, "").slice(0, 6))} required />
              </label>
              <div className="account-action-row">
                <button type="submit" className="primary-button" disabled={busy}>Verify and update</button>
                <button type="button" className="auth-text-button" onClick={() => { setChallengeId(""); setCode(""); }}>Cancel</button>
              </div>
            </form>
          )}
        </section>

        <form className="profile-management-card" onSubmit={changePassword}>
          <span className="eyebrow">SECURITY</span>
          <h3>Change password</h3>
          <label className="account-field">
            Current password
            <input type="password" autoComplete="current-password" value={currentPassword} onChange={(event) => setCurrentPassword(event.target.value)} required />
          </label>
          <label className="account-field">
            New password
            <input type="password" autoComplete="new-password" minLength={8} value={newPassword} onChange={(event) => setNewPassword(event.target.value)} required />
          </label>
          <button type="submit" className="secondary-button" disabled={busy}>Update password</button>
        </form>

        <section className="profile-management-card account-session-card">
          <span className="eyebrow">SECURITY</span>
          <h3>Manage devices</h3>
          <p className="account-help">Your sign-in is protected by a secure, HTTP-only session cookie. End every active session if you no longer recognize a device.</p>
          <button type="button" className="secondary-button" onClick={signOutAll} disabled={busy}>Sign out of all devices</button>
        </section>
      </div>
    </section>
  );
}

export default AccountSettings;
