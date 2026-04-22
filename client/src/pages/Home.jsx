import { useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import AuthButton from "../components/AuthButton";
import InputField from "../components/InputField";
import PasswordField from "../components/PasswordField";
import SocialLoginGroup from "../components/SocialLoginGroup";
import Logo from "../components/Logo";
import { login } from "../services/auth";
import "../styles/home.css";
import queueHero from "../assets/queue-hero.svg";

export default function Home() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from?.pathname || "/dashboard";

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await login(email, password);
      navigate(from, { replace: true });
    } catch (err) {
      setError(err?.message || "Login failed");
    } finally {
      setLoading(false);
    }
  };



  const handleForgot = () => {
    alert("Password reset flow is coming soon");
  };

  return (
    <main className="home-shell">
      <section className="home-left" role="region" aria-label="Welcome and Sign In">
        <div className="home-card">
          <header className="home-header card-header">
            <div className="brand">
              <Logo size={28} color="var(--primary)" />
              <span className="brand-name">Sajilo Pālo</span>
            </div>
            <h1 className="home-title">Sajilo Pālo — Don't worry about standing in queue.</h1>
            <div className="card-hero">
              <img src={queueHero} className="card-hero-image" alt="Smart token and queue management illustration" />
            </div>
          </header>
          <SocialLoginGroup />
          <div className="divider" aria-hidden="true"><span>or</span></div>

          {error ? <div className="error-banner" role="alert">{error}</div> : null}

          <form onSubmit={handleSubmit} className="auth-form" noValidate>
            <InputField
              label="Email"
              type="email"
              name="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              required
              autoComplete="email"
            />

            <PasswordField
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />

            <div className="form-row between">
              <label className="checkbox">
                <input
                  type="checkbox"
                  checked={remember}
                  onChange={(e) => setRemember(e.target.checked)}
                />
                <span>Remember me</span>
              </label>
              <button type="button" className="link-btn" onClick={handleForgot}>Forgot password?</button>
            </div>

            <AuthButton variant="primary" loading={loading} className="w-100" type="submit">
              {loading ? "Signing in..." : "Sign in"}
            </AuthButton>
          </form>

          <footer className="home-footer" aria-label="Register">
            <span>Don't have an account?</span> <Link to="/register" className="link-strong">Create one</Link>
          </footer>
        </div>
      </section>
    </main>
  );
}