import { useState } from "react";
import "./login.css";
import netLogo from "../assets/netflix.png";
import { Link, useNavigate } from "react-router-dom";
import api from "../api";

function Signup() {
  const navigate = useNavigate();
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  async function handleSignup(event) {
    event.preventDefault();
    setError("");
    try {
      await api.post("/signup", { username, email, password });
      navigate("/login");
    } catch (requestError) {
      setError(
        requestError.response?.data?.message ||
          "Unable to create your account. Please try again."
      );
    }
  }

  return (
    <div className='details'>
      <form className="loginname" onSubmit={handleSignup}>
        <div className='Netflix'>
          <img src={netLogo} alt="Netflix" />
        </div>
        <h1 className='sign-in'>Create Account</h1>
        <input type="text" placeholder='Enter your username' autoComplete="username" value={username} onChange={(e) => setUsername(e.target.value)} required />
        <input type="email" placeholder='Enter Email id' autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        <input type="password" placeholder='Enter Password' autoComplete="new-password" minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} required />
        {error && <p className="login-error" role="alert">{error}</p>}
        <button type="submit">Sign Up</button>
        <p className="auth-switch">Already have an account? <Link to="/login">Sign in</Link></p>
      </form>
    </div>
  );
}

export default Signup;