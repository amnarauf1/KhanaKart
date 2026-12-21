import { useState } from "react";
import { LogOut, UserCircle2, Sparkles, UtensilsCrossed, X, Save } from "lucide-react";
import { api } from "../api";
import { useToast } from "./Toast";

const ROLE_LABELS = {
  customer: "Customer",
  owner: "Restaurant Partner",
  rider: "Delivery Rider",
};

export default function Navbar({ user, onLogout, onUserUpdate }) {
  const toast = useToast();
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    name: user?.name || "",
    phone: user?.phone || "",
    default_address: user?.default_address || "",
  });

  const openProfile = () => {
    setForm({
      name: user?.name || "",
      phone: user?.phone || "",
      default_address: user?.default_address || "",
    });
    setEditing(true);
  };

  const saveProfile = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const updated = await api("/auth/profile", "PATCH", form);
      onUserUpdate(updated);
      toast.success("Profile updated");
      setEditing(false);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <header className="topbar">
        <div className="topbar-inner">
          <div className="brand">
            <div className="brand-logo">
              <UtensilsCrossed size={20} />
            </div>
            <div>
              <div className="brand-name">KhanaKart</div>
              <div className="brand-tag">Fresh food, delivered fast</div>
            </div>
          </div>

          {user ? (
            <div className="nav-right">
              <span className="live-pill" title="Real-time order & menu sync active">
                <span className="live-dot" /> Live
              </span>
              <span className={`role-badge role-${user.role}`}>
                {ROLE_LABELS[user.role] || user.role}
              </span>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={openProfile}
                title="Edit profile & saved address"
              >
                <UserCircle2 size={17} />
                <span className="hide-xs">{user.name}</span>
              </button>
              <button type="button" className="btn btn-outline-light btn-sm" onClick={onLogout}>
                <LogOut size={15} />
                <span className="hide-xs">Sign out</span>
              </button>
            </div>
          ) : (
            <div className="nav-right">
              <span className="promo-nav-pill">
                <Sparkles size={14} /> Use code <strong>KHANA10</strong> for 10% off
              </span>
            </div>
          )}
        </div>
      </header>

      {editing && (
        <div className="modal-backdrop" onClick={() => setEditing(false)}>
          <form
            className="modal-card"
            onClick={(e) => e.stopPropagation()}
            onSubmit={saveProfile}
          >
            <div className="modal-head">
              <h3>Account & Delivery Profile</h3>
              <button
                type="button"
                className="icon-btn"
                onClick={() => setEditing(false)}
                aria-label="Close"
              >
                <X size={18} />
              </button>
            </div>
            <label className="field-label">
              Full Name
              <input
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                required
                minLength={2}
              />
            </label>
            <label className="field-label">
              Phone Number
              <input
                value={form.phone}
                placeholder="+92 300 0000000"
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
              />
            </label>
            {user?.role === "customer" && (
              <label className="field-label">
                Default Delivery Address
                <input
                  value={form.default_address}
                  placeholder="House, street, sector, city"
                  onChange={(e) => setForm({ ...form, default_address: e.target.value })}
                />
              </label>
            )}
            <div className="modal-actions">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setEditing(false)}
              >
                Cancel
              </button>
              <button className="btn btn-primary" disabled={saving}>
                <Save size={15} /> {saving ? "Saving..." : "Save Profile"}
              </button>
            </div>
          </form>
        </div>
      )}
    </>
  );
}
