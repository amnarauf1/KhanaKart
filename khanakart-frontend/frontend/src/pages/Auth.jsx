import { useState } from "react";
import {
  Mail,
  Lock,
  User,
  Phone,
  Eye,
  EyeOff,
  ShoppingBag,
  Store,
  Bike,
  Clock,
  ShieldCheck,
  Sparkles,
  ArrowRight,
} from "lucide-react";
import { api } from "../api";
import { useToast } from "../components/Toast";

const DEMO_ACCOUNTS = [
  { label: "Customer Demo", email: "customer@khanakart.pk", role: "customer" },
  { label: "Owner Demo", email: "owner@khanakart.pk", role: "owner" },
  { label: "Rider Demo", email: "rider@khanakart.pk", role: "rider" },
];

export default function Auth({ onLogin }) {
  const toast = useToast();
  const [isNew, setNew] = useState(false);
  const [showPw, setShowPw] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [f, setF] = useState({
    name: "",
    email: "",
    password: "",
    phone: "",
    role: "customer",
  });

  const setField = (k, v) => {
    setError("");
    setF((prev) => ({ ...prev, [k]: v }));
  };

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const payload = isNew
        ? f
        : { email: f.email, password: f.password };
      const res = await api(isNew ? "/auth/register" : "/auth/login", "POST", payload);
      toast.success(`Welcome${res.name ? `, ${res.name}` : ""}!`);
      onLogin(res);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const quickDemoLogin = async (email) => {
    setNew(false);
    setError("");
    setF((prev) => ({ ...prev, email, password: "demo123" }));
    setBusy(true);
    try {
      const res = await api("/auth/login", "POST", { email, password: "demo123" });
      toast.success(`Signed in as ${res.name} (${res.role})`);
      onLogin(res);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="auth-layout anim-in">
      <section className="auth-hero">
        <div>
          <div className="hero-eyebrow">
            <Sparkles size={14} /> Commercial Food Delivery Platform
          </div>
          <h1>Hot meals from local kitchens to your doorstep.</h1>
          <p className="auth-hero-sub">
            Discover curated restaurants, customize your cart with promo codes,
            track live kitchen preparation, and coordinate real-time rider dispatch
            all from one unified platform.
          </p>
        </div>

        <div className="hero-perks">
          <div className="perk-box">
            <Clock size={20} color="#fbbf24" />
            <strong>Live Tracking</strong>
            <span>6-stage order status synced every few seconds</span>
          </div>
          <div className="perk-box">
            <Store size={20} color="#fbbf24" />
            <strong>Partner Kitchens</strong>
            <span>Real-time stock, menu controls & analytics</span>
          </div>
          <div className="perk-box">
            <ShieldCheck size={20} color="#fbbf24" />
            <strong>Atomic Checkout</strong>
            <span>PostgreSQL row locks prevent overselling</span>
          </div>
        </div>
      </section>

      <form className="card auth-card" onSubmit={submit}>
        <div className="tab-switch">
          <button
            type="button"
            className={!isNew ? "active" : ""}
            onClick={() => {
              setNew(false);
              setError("");
            }}
          >
            Sign In
          </button>
          <button
            type="button"
            className={isNew ? "active" : ""}
            onClick={() => {
              setNew(true);
              setError("");
            }}
          >
            Create Account
          </button>
        </div>

        <div>
          <h2>{isNew ? "Join KhanaKart" : "Welcome back"}</h2>
          <p className="muted-sm">
            {isNew
              ? "Choose your portal role and get started in seconds."
              : "Sign in to access your customer, partner, or rider dashboard."}
          </p>
        </div>

        {error && <div className="error-banner">{error}</div>}

        {isNew && (
          <>
            <label className="field-label">
              Full Name
              <div className="input-icon-wrap">
                <User size={16} className="lead" />
                <input
                  value={f.name}
                  placeholder="e.g. Ayesha Khan"
                  onChange={(e) => setField("name", e.target.value)}
                  required
                  minLength={2}
                />
              </div>
            </label>

            <div className="field-label">
              <span>Account Role</span>
              <div className="role-selector">
                {[
                  { id: "customer", label: "Customer", icon: <ShoppingBag size={18} /> },
                  { id: "owner", label: "Restaurant", icon: <Store size={18} /> },
                  { id: "rider", label: "Rider", icon: <Bike size={18} /> },
                ].map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    className={`role-option ${f.role === r.id ? "selected" : ""}`}
                    onClick={() => setField("role", r.id)}
                  >
                    {r.icon}
                    <span>{r.label}</span>
                  </button>
                ))}
              </div>
            </div>
          </>
        )}

        <label className="field-label">
          Email Address
          <div className="input-icon-wrap">
            <Mail size={16} className="lead" />
            <input
              type="email"
              value={f.email}
              placeholder="you@example.com"
              onChange={(e) => setField("email", e.target.value)}
              required
            />
          </div>
        </label>

        {isNew && (
          <label className="field-label">
            Phone Number (optional)
            <div className="input-icon-wrap">
              <Phone size={16} className="lead" />
              <input
                value={f.phone}
                placeholder="+92 300 0000000"
                onChange={(e) => setField("phone", e.target.value)}
              />
            </div>
          </label>
        )}

        <label className="field-label">
          Password
          <div className="input-icon-wrap">
            <Lock size={16} className="lead" />
            <input
              type={showPw ? "text" : "password"}
              value={f.password}
              placeholder={isNew ? "Minimum 6 characters" : "Enter your password"}
              onChange={(e) => setField("password", e.target.value)}
              required
              minLength={isNew ? 6 : 1}
            />
            <button
              type="button"
              className="input-eye"
              onClick={() => setShowPw(!showPw)}
              aria-label="Toggle password visibility"
            >
              {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
        </label>

        <button className="btn btn-primary btn-full" disabled={busy}>
          {busy
            ? "Please wait..."
            : isNew
            ? "Create Account"
            : "Sign In"}
          {!busy && <ArrowRight size={16} />}
        </button>

        <div className="demo-box">
          <div className="demo-title">Quick 1-Click Demo Access (password: demo123)</div>
          <div className="demo-pills">
            {DEMO_ACCOUNTS.map((d) => (
              <button
                key={d.email}
                type="button"
                className="demo-pill"
                disabled={busy}
                onClick={() => quickDemoLogin(d.email)}
              >
                {d.label}
              </button>
            ))}
          </div>
        </div>
      </form>
    </div>
  );
}
