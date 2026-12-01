
import './login.css';
import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import netLogo from "../assets/netflix.png";
import api from "../api";

function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  async function handleLogin(event) {
    event.preventDefault();
    setError("");
    try {
      const { data } = await api.post("/login", { email, password });
      if (!data.user?.id) {
        throw new Error("The login API did not return a user session.");
      }
      try {
        localStorage.setItem("netflix_user", JSON.stringify(data.user));
      } catch {
        throw new Error("Your browser could not save the sign-in session.");
      }
      const destination = location.state?.from?.pathname || "/home";
      navigate(destination, { replace: true });
    } catch (requestError) {
      setError(
        requestError.response?.data?.message ||
          requestError.message ||
          "Unable to sign in. Check your details and try again."
      );
    }
  }

  return (
    <div className='details'>
      <form className="loginname" onSubmit={handleLogin}>
        <div className='Netflix'>
          <img src={netLogo} alt="Netflix" />
        </div>
        <div className="auth-heading">
          <h1 className="sign-in">Sign in</h1>
          <p>Welcome back. Sign in to continue.</p>
        </div>
        <label className="auth-field" htmlFor="login-email">
          <span>Email address</span>
          <input id="login-email" type="email" placeholder="name@example.com" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </label>
        <label className="auth-field" htmlFor="login-password">
          <span>Password</span>
          <input id="login-password" type="password" placeholder="Enter your password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
        </label>
        {error && <p className="login-error" role="alert">{error}</p>}
        <button type="submit">Sign in</button>
        <p className="auth-switch">New to Netflix? <Link to="/signup">Create an account</Link></p>
      </form>
    </div>
  );
}

export default Login;