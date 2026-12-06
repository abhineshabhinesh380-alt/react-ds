import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api";
import useAuth from "../components/useAuth";
import "./home.css";

function PaymentMethods() {
  const { user } = useAuth();
  const [billing, setBilling] = useState(null);
  const [loading, setLoading] = useState(Boolean(user));
  const [busyId, setBusyId] = useState("");
  const [error, setError] = useState("");

  const loadBilling = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const { data } = await api.get("/api/billing");
      setBilling(data);
      setError("");
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Could not load payment information.");
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (!user) return undefined;
    let active = true;
    api.get("/api/billing")
      .then(({ data }) => {
        if (active) {
          setBilling(data);
          setError("");
        }
      })
      .catch((requestError) => {
        if (active) {
          setError(requestError.response?.data?.message || "Could not load payment information.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [user]);

  async function setDefault(methodId) {
    setBusyId(methodId);
    setError("");
    try {
      await api.patch(`/api/billing/payment-methods/${methodId}/default`);
      await loadBilling();
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Could not update the default payment method.");
    } finally {
      setBusyId("");
    }
  }

  async function removeMethod(method) {
    if (!window.confirm(`Remove ${method.label} from your payment methods?`)) return;
    setBusyId(method._id);
    setError("");
    try {
      await api.delete(`/api/billing/payment-methods/${method._id}`);
      await loadBilling();
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Could not remove this payment method.");
    } finally {
      setBusyId("");
    }
  }

  if (!user) {
    return (
      <section className="content-page">
        <div className="page-heading"><div><p className="eyebrow">BILLING</p><h2>Payment methods</h2></div></div>
        <p className="catalog-state">Sign in to manage payment methods.</p>
        <Link to="/login" className="primary-button">Sign in</Link>
      </section>
    );
  }

  return (
    <section className="content-page payment-page">
      <div className="page-heading">
        <div><p className="eyebrow">BILLING & PAYMENTS</p><h2>Payment methods</h2></div>
        <div className="profile-account-links">
          <Link to="/membership">Manage membership</Link>
          <Link to="/profile?section=account">Account settings</Link>
        </div>
      </div>
      {error && <p className="login-error account-message" role="alert">{error}</p>}
      {loading && <p className="catalog-state" role="status">Loading payment information…</p>}
      {!loading && billing && (
        <>
          <section className="profile-management-card">
            <div className="profile-edit-heading">
              <div><span className="eyebrow">SAVED PAYMENT METHODS</span><h3>Securely saved with Razorpay</h3></div>
              <Link to="/membership" className="secondary-button">Add through checkout</Link>
            </div>
            <p className="account-help">
              Choose UPI (including supported apps such as Google Pay, PhonePe, or Paytm), debit/credit card, or net banking during secure Razorpay Checkout. A reusable payment token is saved here only when the gateway returns one.
            </p>
            {billing.paymentMethods?.length ? (
              <div className="payment-method-list">
                {billing.paymentMethods.map((method) => (
                  <article className="payment-method-row" key={method._id}>
                    <span className="payment-method-icon" aria-hidden="true">
                      {method.type === "card" ? "▰" : method.type === "upi" ? "↗" : "▤"}
                    </span>
                    <div className="payment-method-details">
                      <strong>{method.label}</strong>
                      <small>{method.type.toUpperCase()}{method.last4 ? ` · •••• ${method.last4}` : ""}</small>
                    </div>
                    {method.isDefault ? (
                      <span className="payment-default-label">Default</span>
                    ) : (
                      <button type="button" className="auth-text-button" onClick={() => setDefault(method._id)} disabled={busyId === method._id}>Set default</button>
                    )}
                    <button type="button" className="payment-remove-button" onClick={() => removeMethod(method)} disabled={busyId === method._id}>Remove</button>
                  </article>
                ))}
              </div>
            ) : (
              <div className="payment-empty-state">
                <strong>No reusable payment methods yet</strong>
                <p>Complete a Razorpay subscription checkout. If the gateway issues a reusable token, it will appear here masked.</p>
                <Link to="/membership" className="primary-button">View membership plans</Link>
              </div>
            )}
            <p className="billing-disclaimer">
              Full card numbers, CVVs, UPI PINs, and OTPs are never stored in MongoDB. Removing or changing a reusable method requires a supported provider token.
            </p>
          </section>

          <section className="profile-management-card transaction-section">
            <div className="profile-edit-heading">
              <div><span className="eyebrow">PAYMENT HISTORY</span><h3>Recent transactions</h3></div>
            </div>
            {billing.transactions?.length ? (
              <div className="transaction-list">
                {billing.transactions.map((transaction) => (
                  <article className="transaction-row" key={transaction._id}>
                    <div>
                      <strong>{transaction.method ? `${transaction.method} payment` : "Membership payment"}</strong>
                      <small>{new Date(transaction.createdAt).toLocaleDateString()} · {transaction.status}</small>
                    </div>
                    <strong>{new Intl.NumberFormat("en-IN", {
                      style: "currency",
                      currency: transaction.currency || "INR",
                      maximumFractionDigits: 0,
                    }).format(transaction.amount / 100)}</strong>
                    {transaction.gatewayInvoiceId ? (
                      <a
                        href={`${api.defaults.baseURL}/api/billing/transactions/${transaction._id}/invoice`}
                        target="_blank"
                        rel="noreferrer"
                        className="auth-text-button"
                      >
                        Download invoice
                      </a>
                    ) : (
                      <span className="invoice-unavailable">Invoice unavailable</span>
                    )}
                  </article>
                ))}
              </div>
            ) : (
              <p className="account-help">Your verified Razorpay transactions will appear here.</p>
            )}
          </section>
        </>
      )}
    </section>
  );
}

export default PaymentMethods;
