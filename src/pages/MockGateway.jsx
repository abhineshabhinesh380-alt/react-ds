import { useState } from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import api from "../api";
import useAuth from "../components/useAuth";
import "./home.css";

function MockGateway() {
  const { setUser } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const checkout = location.state;

  const [method, setMethod] = useState(checkout?.initialMethod || "upi");
  const [busy, setBusy] = useState(false);

  if (!checkout?.plan || !checkout?.planId) {
    return <Navigate to="/membership" replace />;
  }

  const retryState =
    checkout.isSignup && checkout.pendingSignup
      ? { pendingSignup: checkout.pendingSignup, planId: checkout.planId }
      : { planId: checkout.planId };

  async function submitPayment(outcome) {
    setBusy(true);
    try {
      if (checkout.isSignup && checkout.pendingSignup) {
        const { data: paymentData } = await api.post("/api/auth/signup/payment/verify", {
          intentId: checkout.intentId,
          plan: checkout.planId,
          signature: checkout.signature,
          paymentMethodType: method,
          outcome,
          signupToken: checkout.pendingSignup.signupToken,
        });
        const { data: signupData } = await api.post("/api/auth/signup", {
          username: checkout.pendingSignup.username,
          identifier: checkout.pendingSignup.identifier,
          password: checkout.pendingSignup.password,
          signupToken: checkout.pendingSignup.signupToken,
          paymentToken: paymentData.paymentToken,
        });
        if (!signupData.user?.id) {
          throw new Error("Account creation response was incomplete.");
        }
        setUser(signupData.user);
        navigate("/payment-result", {
          replace: true,
          state: {
            status: "success",
            message: "MockGateway verified your payment. Your account and membership are now active.",
          },
        });
        return;
      }

      await api.post("/api/billing/confirm", {
        mode: checkout.mode || "mockgateway",
        localSubscriptionId: checkout.localSubscriptionId,
        paymentMethodType: method,
        intentId: checkout.intentId,
        signature: checkout.signature,
        outcome,
      });
      navigate("/payment-result", {
        replace: true,
        state: {
          status: "success",
          message: "MockGateway verified your payment. Your membership is now active.",
        },
      });
    } catch (requestError) {
      navigate("/payment-result", {
        replace: true,
        state: {
          status: "failure",
          retryState,
          message:
            requestError.response?.data?.message ||
            requestError.message ||
            "Payment could not be completed. No membership was activated.",
        },
      });
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="payment-result-page">
      <div className="demo-checkout-modal" role="region" aria-label="MockGateway checkout">
        <div className="demo-checkout-header">
          <div>
            <span className="eyebrow">
              {checkout.mode === "mockgateway" ? "MOCKGATEWAY CHECKOUT" : "TEST MODE CHECKOUT"}
            </span>
            <h3>Netflix · {checkout.plan.name} Plan</h3>
          </div>
          <button
            type="button"
            className="media-close"
            onClick={() => navigate("/membership", { replace: true, state: retryState })}
            aria-label="Cancel and return to plans"
            disabled={busy}
          >
            ×
          </button>
        </div>

        <p className="demo-checkout-amount">
          ₹{checkout.plan.amount} <small>/ month · {checkout.plan.quality}</small>
        </p>

        <div className="demo-checkout-methods" role="radiogroup" aria-label="Payment method">
          {[
            { id: "upi", title: "UPI AutoPay", subtitle: "Google Pay, PhonePe, Paytm, BHIM" },
            { id: "card", title: "Credit / Debit Card", subtitle: "Visa •••• 4242" },
            { id: "netbanking", title: "Net Banking", subtitle: "HDFC / SBI / ICICI" },
          ].map((option) => (
            <label
              key={option.id}
              className={`demo-checkout-option${method === option.id ? " active" : ""}`}
            >
              <input
                type="radio"
                name="mockGatewayMethod"
                value={option.id}
                checked={method === option.id}
                onChange={() => setMethod(option.id)}
                disabled={busy}
              />
              <span>
                <strong>{option.title}</strong>
                <small>{option.subtitle}</small>
              </span>
            </label>
          ))}
        </div>

        <div className="demo-checkout-actions">
          <button
            type="button"
            className="secondary-button"
            onClick={() => navigate("/membership", { replace: true, state: retryState })}
            disabled={busy}
          >
            Cancel
          </button>
          <button
            type="button"
            className="secondary-button"
            onClick={() => submitPayment("failed")}
            disabled={busy}
          >
            Simulate Failure
          </button>
          <button
            type="button"
            className="primary-button"
            onClick={() => submitPayment("success")}
            disabled={busy}
          >
            {busy ? "Processing…" : `Pay ₹${checkout.plan.amount}`}
          </button>
        </div>
      </div>
    </main>
  );
}

export default MockGateway;
