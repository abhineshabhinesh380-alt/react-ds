import { useCallback, useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import api from "../api";
import useAuth from "../components/useAuth";
import subscriptionPlans from "../data/subscriptionPlans";
import "./home.css";

function loadRazorpay() {
  if (window.Razorpay) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const existing = document.querySelector('script[data-razorpay-checkout="true"]');
    if (existing) {
      existing.addEventListener("load", resolve, { once: true });
      existing.addEventListener("error", reject, { once: true });
      return;
    }
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    script.dataset.razorpayCheckout = "true";
    script.onload = resolve;
    script.onerror = () => reject(new Error("Could not load the Razorpay checkout."));
    document.body.appendChild(script);
  });
}

function Membership() {
  const { user, signOut } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const pendingSignup = location.state?.pendingSignup || null;
  const initialPlanId = location.state?.planId || "basic";

  const [step, setStep] = useState(
    location.state?.planId || pendingSignup ? "plans" : "intro"
  );
  const [selectedPlanId, setSelectedPlanId] = useState(initialPlanId);
  const [billing, setBilling] = useState(null);
  const [loading, setLoading] = useState(Boolean(user));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadBilling = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const { data } = await api.get("/api/billing");
      setBilling(data);
      setError("");
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Could not load membership details.");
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
          setError(requestError.response?.data?.message || "Could not load membership details.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [user]);

  const selectedPlan =
    subscriptionPlans.find((item) => item.id === selectedPlanId) || subscriptionPlans[1];

  async function startPayment(chosenMethod) {
    if (!user && !pendingSignup) {
      navigate("/signup", { state: { planId: selectedPlan.id } });
      return;
    }
    setError("");
    setNotice("");
    setBusy(true);
    try {
      if (pendingSignup && !user) {
        const { data } = await api.post("/api/auth/signup/payment/intent", {
          plan: selectedPlan.id,
          signupToken: pendingSignup.signupToken,
        });
        setBusy(false);
        navigate("/mockgateway", {
          state: {
            mode: data.mode || "mockgateway",
            isSignup: true,
            intentId: data.intentId,
            signature: data.signature,
            plan: data.planInfo || selectedPlan,
            planId: selectedPlan.id,
            initialMethod: chosenMethod === "card" ? "card" : "upi",
            pendingSignup,
          },
        });
        return;
      }

      const { data } = await api.post("/api/billing/subscribe", { plan: selectedPlan.id });
      if (data.mode === "demo" || data.mode === "mockgateway") {
        setBusy(false);
        navigate("/mockgateway", {
          state: {
            mode: data.mode,
            isSignup: false,
            intentId: data.intentId,
            signature: data.signature,
            localSubscriptionId: data.localSubscriptionId,
            plan: data.plan || selectedPlan,
            planId: selectedPlan.id,
            initialMethod: chosenMethod === "card" ? "card" : "upi",
          },
        });
        return;
      }
      await loadRazorpay();
      const checkout = new window.Razorpay({
        key: data.keyId,
        subscription_id: data.subscriptionId,
        name: "Netflix",
        description: `${selectedPlan.name} monthly membership`,
        prefill: {
          name: user.username,
          email: user.email || undefined,
          contact: user.phone || undefined,
        },
        theme: { color: "#E50914" },
        handler: async (response) => {
          setBusy(true);
          try {
            await api.post("/api/billing/confirm", {
              localSubscriptionId: data.localSubscriptionId,
              razorpaySubscriptionId: response.razorpay_subscription_id,
              razorpayPaymentId: response.razorpay_payment_id,
              razorpaySignature: response.razorpay_signature,
            });
            setNotice("Your subscription is active. Payment was verified by Razorpay.");
            await loadBilling();
            navigate("/home", { replace: true });
          } catch (requestError) {
            navigate("/payment-result", {
              state: {
                status: "failure",
                message: requestError.response?.data?.message ||
                  "Payment may have been received, but confirmation could not be completed. Contact support before trying again.",
              },
            });
          } finally {
            setBusy(false);
          }
        },
        modal: {
          ondismiss: () => setBusy(false),
        },
      });
      checkout.on("payment.failed", (response) => {
        navigate("/payment-result", {
          state: {
            status: "failure",
            message: response.error?.description || "Payment was not completed. No subscription was activated.",
          },
        });
        setBusy(false);
      });
      checkout.open();
    } catch (requestError) {
      setError(requestError.response?.data?.message || requestError.message || "Could not start secure checkout.");
      setBusy(false);
    }
  }

  async function cancelMembership() {
    if (!window.confirm("Cancel your membership at the end of the current billing period?")) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const { data } = await api.post("/api/billing/cancel");
      setNotice(data.message);
      await loadBilling();
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Could not cancel this membership.");
    } finally {
      setBusy(false);
    }
  }

  async function handleSignOut() {
    await signOut();
    navigate("/login");
  }

  const currentPlan = billing?.subscription?.plan;

  return (
    <section className="nf-onboarding-page">
      <header className="nf-onboarding-header">
        <Link to="/home" className="nf-onboarding-logo" aria-label="Netflix home">
          NETFLIX
        </Link>
        {user ? (
          <div className="nf-onboarding-header-links">
            <Link to="/payment-methods" className="nf-onboarding-link">Payment history</Link>
            <button type="button" className="nf-onboarding-signout" onClick={handleSignOut}>
              Sign Out
            </button>
          </div>
        ) : (
          <Link to="/login" className="nf-onboarding-signout">Sign In</Link>
        )}
      </header>

      <div className="nf-onboarding-body">
        {user && billing?.subscription && (
          <div className="nf-current-plan-banner">
            <div>
              <span className="nf-current-eyebrow">CURRENT PLAN</span>
              <strong>{billing.plans?.[currentPlan]?.name || currentPlan} membership</strong>
              <span>
                {" · "}
                {billing.subscription.cancelAtPeriodEnd ? "Cancellation scheduled" : "Active"}
              </span>
            </div>
            {!billing.subscription.cancelAtPeriodEnd && (
              <button type="button" className="nf-cancel-btn" onClick={cancelMembership} disabled={busy}>
                Cancel membership
              </button>
            )}
          </div>
        )}

        {error && <p className="nf-error-banner" role="alert">{error}</p>}
        {notice && <p className="nf-notice-banner" role="status">{notice}</p>}
        {loading && <p className="nf-loading-text" role="status">Loading plans…</p>}

        {step === "intro" && (
          <div className="nf-step-card nf-step-intro">
            <div className="nf-step-icon" aria-hidden="true">✓</div>
            <p className="nf-step-count">Step <strong>2</strong> of <strong>3</strong></p>
            <h1>Choose your plan</h1>
            <ul className="nf-check-list">
              <li><span>✓</span> No commitments, cancel anytime.</li>
              <li><span>✓</span> Everything on Netflix for one low price.</li>
              <li><span>✓</span> No ads and no extra fees. Ever.</li>
            </ul>
            <button
              type="button"
              className="nf-next-button"
              onClick={() => setStep("plans")}
            >
              Next
            </button>
          </div>
        )}

        {step === "plans" && (
          <div className="nf-step-card nf-step-plans">
            <p className="nf-step-count">Step <strong>2</strong> of <strong>3</strong></p>
            <h1>Choose the plan that&apos;s right for you</h1>

            <div className="nf-plan-selector" role="radiogroup" aria-label="Subscription plans">
              {subscriptionPlans.map((plan) => {
                const isSelected = selectedPlan.id === plan.id;
                return (
                  <button
                    key={plan.id}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    className={`nf-plan-tile${isSelected ? " selected" : ""}${plan.popular ? " has-popular" : ""}`}
                    onClick={() => setSelectedPlanId(plan.id)}
                  >
                    {plan.popular && <span className="nf-popular-tag">Most Popular</span>}
                    <span className="nf-plan-tile-name">{plan.name}</span>
                    <span className="nf-plan-tile-res">{plan.quality}</span>
                    {isSelected && <span className="nf-plan-tile-check" aria-hidden="true">✓</span>}
                  </button>
                );
              })}
            </div>

            <div className="nf-plan-specs">
              <div className="nf-spec-row">
                <span>Monthly price</span>
                <strong>₹{selectedPlan.amount}</strong>
              </div>
              <div className="nf-spec-row">
                <span>Video and sound quality</span>
                <strong>{selectedPlan.qualityLabel}</strong>
              </div>
              <div className="nf-spec-row">
                <span>Resolution</span>
                <strong>{selectedPlan.resolution}</strong>
              </div>
              <div className="nf-spec-row">
                <span>Supported devices</span>
                <strong>{selectedPlan.devices}</strong>
              </div>
              <div className="nf-spec-row">
                <span>Devices your household can watch at the same time</span>
                <strong>{selectedPlan.screens}</strong>
              </div>
              <div className="nf-spec-row">
                <span>Download devices</span>
                <strong>{selectedPlan.downloadDevices}</strong>
              </div>
            </div>

            <p className="nf-plan-legal">
              HD (720p), Full HD (1080p), Ultra HD (4K) and HDR availability subject to your internet service and device capabilities. Not all content is available in all resolutions.
            </p>
            <p className="nf-plan-legal">
              Only people who live with you may use your account. Watch on 4 different devices at the same time with Premium, 2 with Standard, and 1 with Basic and Mobile.
            </p>

            <div className="nf-step-actions">
              <button
                type="button"
                className="nf-next-button"
                onClick={() => setStep("payment")}
              >
                Next
              </button>
            </div>
          </div>
        )}

        {step === "payment" && (
          <div className="nf-step-card nf-step-payment">
            <div className="nf-step-icon" aria-hidden="true">🔒</div>
            <p className="nf-step-count">Step <strong>3</strong> of <strong>3</strong></p>
            <h1>Choose how to pay</h1>
            <p className="nf-payment-subtitle">
              Your payment is encrypted and you can change how you pay anytime.
            </p>
            <p className="nf-payment-bold">
              Secure for peace of mind.<br />Cancel easily online.
            </p>

            <div className="nf-encrypted-label">
              End-to-end encrypted 🔒
            </div>

            <div className="nf-payment-options">
              <button
                type="button"
                className="nf-payment-option"
                onClick={() => startPayment("card")}
                disabled={busy}
              >
                <span className="nf-payment-option-left">
                  <span className="nf-payment-option-title">Credit or Debit Card</span>
                  <span className="nf-payment-badges">
                    <span className="nf-badge-visa">VISA</span>
                    <span className="nf-badge-mc">●●</span>
                  </span>
                </span>
                <span className="nf-payment-chevron" aria-hidden="true">›</span>
              </button>

              <button
                type="button"
                className="nf-payment-option"
                onClick={() => startPayment("upi")}
                disabled={busy}
              >
                <span className="nf-payment-option-left">
                  <span className="nf-payment-option-title">UPI AutoPay</span>
                  <span className="nf-payment-badges">
                    <span className="nf-badge-upi">G Pay</span>
                    <span className="nf-badge-upi">PhonePe</span>
                    <span className="nf-badge-upi">Paytm</span>
                    <span className="nf-badge-upi">BHIM</span>
                  </span>
                </span>
                <span className="nf-payment-chevron" aria-hidden="true">›</span>
              </button>
            </div>

            <button
              type="button"
              className="nf-back-link"
              onClick={() => setStep("plans")}
              disabled={busy}
            >
              ← Change plan ({selectedPlan.name} · ₹{selectedPlan.amount}/month)
            </button>
          </div>
        )}
      </div>
    </section>
  );
}

export default Membership;
