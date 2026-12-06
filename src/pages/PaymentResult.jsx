import { Link, useLocation, Navigate } from "react-router-dom";
import "./home.css";

function PaymentResult() {
  const { state } = useLocation();
  if (!state?.status || !["success", "failure"].includes(state.status)) {
    return <Navigate to="/membership" replace />;
  }
  const succeeded = state.status === "success";
  return (
    <main className="payment-result-page">
      <div className={`payment-result-card${succeeded ? " success" : " failure"}`}>
        <span className="payment-result-icon" aria-hidden="true">{succeeded ? "✓" : "×"}</span>
        <p className="eyebrow">{succeeded ? "PAYMENT VERIFIED" : "PAYMENT NOT COMPLETED"}</p>
        <h1>{succeeded ? "You’re all set." : "We couldn’t complete that payment."}</h1>
        <p>
          {succeeded
            ? state.message || "Payment confirmed. Your plan and transaction are saved to your account."
            : state.message || "No membership was activated. You can try another payment method."}
        </p>
        <div className="payment-result-actions">
          <Link
            to={succeeded ? "/home" : "/membership"}
            state={!succeeded && state.retryState ? state.retryState : undefined}
            className="primary-button"
          >
            {succeeded ? "Start watching" : "Back to plans"}
          </Link>
          <Link to="/payment-methods" className="secondary-button">View billing</Link>
        </div>
      </div>
    </main>
  );
}

export default PaymentResult;
