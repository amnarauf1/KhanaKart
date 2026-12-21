import { useState } from "react";
import {
  TrendingUp,
  ChefHat,
  CheckCircle2,
  Receipt,
  Plus,
  Edit3,
  Trash2,
  Settings,
  X,
  Power,
  Flame,
} from "lucide-react";
import { api, useLive } from "../api";
import { useToast } from "../components/Toast";
import OrderCard from "../components/OrderCard";
import FoodImage from "../components/FoodImage";

const NEXT = {
  placed: ["accepted", "rejected"],
  accepted: ["preparing"],
  preparing: ["ready"],
};

const EMPTY_ITEM = {
  name: "",
  description: "",
  category: "Mains",
  price: "",
  stock: "",
  is_veg: false,
  is_popular: false,
  is_available: true,
  image_url: "",
};

const CATEGORIES = ["Starters", "Mains", "Sides", "Drinks", "Desserts"];

export default function Owner() {
  const toast = useToast();
  const { data, error, loading, load } = useLive("/owner/dashboard");

  const [place, setPlace] = useState({
    name: "",
    cuisine: "",
    description: "",
    address: "Gulberg III, Lahore",
    delivery_time: "25-35 min",
    delivery_fee: 150,
    min_order: 350,
    is_open: true,
    promo_tag: "",
    theme_color: "#14532d",
    image_url: "",
  });

  const [item, setItem] = useState(EMPTY_ITEM);
  const [savingItem, setSavingItem] = useState(false);
  const [queueTab, setQueueTab] = useState("active");
  const [settingsOpen, setSettingsOpen] = useState(false);

  const createRestaurant = async (e) => {
    e.preventDefault();
    try {
      await api("/owner/restaurant", "POST", {
        ...place,
        delivery_fee: Number(place.delivery_fee),
        min_order: Number(place.min_order),
        promo_tag: place.promo_tag || null,
        image_url: place.image_url?.trim() || null,
      });
      toast.success("Restaurant launched! Now add dishes to your menu.");
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const openSettings = () => {
    if (!data?.restaurant) return;
    setPlace({
      ...data.restaurant,
      promo_tag: data.restaurant.promo_tag || "",
      image_url: data.restaurant.image_url || "",
    });
    setSettingsOpen(true);
  };

  const saveSettings = async (e) => {
    e.preventDefault();
    try {
      await api("/owner/restaurant", "PUT", {
        ...place,
        delivery_fee: Number(place.delivery_fee),
        min_order: Number(place.min_order),
        promo_tag: place.promo_tag || null,
        image_url: place.image_url?.trim() || null,
      });
      toast.success("Store settings updated");
      setSettingsOpen(false);
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const toggleOpen = async () => {
    try {
      const res = await api("/owner/restaurant/toggle", "PATCH");
      toast.info(res.is_open ? "Store is now OPEN for orders" : "Store is now CLOSED");
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const saveItem = async (e) => {
    e.preventDefault();
    setSavingItem(true);
    try {
      const payload = {
        name: item.name,
        description: item.description || "",
        category: item.category || "Mains",
        price: Number(item.price),
        stock: Number(item.stock),
        is_veg: Boolean(item.is_veg),
        is_popular: Boolean(item.is_popular),
        is_available: Boolean(item.is_available),
        image_url: item.image_url?.trim() || null,
      };
      if (item.id) {
        await api(`/owner/items/${item.id}`, "PUT", payload);
        toast.success(`Updated "${item.name}"`);
      } else {
        await api("/owner/items", "POST", payload);
        toast.success(`Added "${item.name}" to menu`);
      }
      setItem(EMPTY_ITEM);
      load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSavingItem(false);
    }
  };

  const toggleDishAvailable = async (dish) => {
    try {
      await api(`/owner/items/${dish.id}/availability`, "PATCH", {
        is_available: !dish.is_available,
      });
      toast.info(`${dish.name} marked ${!dish.is_available ? "available" : "unavailable"}`);
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const deleteDish = async (dish) => {
    try {
      await api(`/owner/items/${dish.id}`, "DELETE");
      toast.info(`Removed "${dish.name}"`);
      if (item.id === dish.id) setItem(EMPTY_ITEM);
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const moveOrder = async (oid, status) => {
    try {
      await api(`/owner/orders/${oid}`, "PATCH", { status });
      toast.success(`Order #${oid} marked ${status}`);
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  if (loading && !data && !error) {
    return (
      <div className="stats-grid">
        {[1, 2, 3, 4].map((n) => (
          <div key={n} className="skeleton" style={{ height: 100 }} />
        ))}
      </div>
    );
  }

  if (!data) {
    if (error.startsWith("Create")) {
      return (
        <form
          className="card anim-in"
          style={{ maxWidth: 540, margin: "24px auto", display: "flex", flexDirection: "column", gap: 14 }}
          onSubmit={createRestaurant}
        >
          <h2>Launch Your Restaurant on KhanaKart</h2>
          <p className="muted-sm">
            Set up your storefront details to start receiving customer orders.
          </p>
          <div className="form-grid-2">
            <label className="field-label">
              Restaurant Name
              <input
                value={place.name}
                onChange={(e) => setPlace({ ...place, name: e.target.value })}
                placeholder="e.g. Spice Route Kitchen"
                required
              />
            </label>
            <label className="field-label">
              Cuisine
              <input
                value={place.cuisine}
                onChange={(e) => setPlace({ ...place, cuisine: e.target.value })}
                placeholder="e.g. Pakistani & BBQ"
                required
              />
            </label>
          </div>
          <label className="field-label">
            Description
            <input
              value={place.description}
              onChange={(e) => setPlace({ ...place, description: e.target.value })}
              placeholder="Signature specialties and vibe"
            />
          </label>
          <label className="field-label">
            Kitchen Address
            <input
              value={place.address}
              onChange={(e) => setPlace({ ...place, address: e.target.value })}
            />
          </label>
          <div className="form-grid-2">
            <label className="field-label">
              Delivery Fee (Rs)
              <input
                type="number"
                value={place.delivery_fee}
                onChange={(e) => setPlace({ ...place, delivery_fee: e.target.value })}
                min={0}
              />
            </label>
            <label className="field-label">
              Minimum Order (Rs)
              <input
                type="number"
                value={place.min_order}
                onChange={(e) => setPlace({ ...place, min_order: e.target.value })}
                min={0}
              />
            </label>
          </div>
          <button className="btn btn-primary btn-full">Launch Restaurant</button>
        </form>
      );
    }
    return <div className="error-banner">{error || "Unable to load dashboard"}</div>;
  }

  const r = data.restaurant;
  const stats = data.stats || {};
  const activeOrders = (data.orders || []).filter((o) =>
    ["placed", "accepted", "preparing", "ready", "picked_up"].includes(o.status)
  );
  const visibleOrders = queueTab === "active" ? activeOrders : data.orders || [];

  return (
    <div className="anim-in">
      <section className="cust-hero">
        <div>
          <h1>{r.name}</h1>
          <p>
            {r.cuisine} • {r.address} • ★ {r.rating} ({r.review_count} reviews)
          </p>
        </div>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <button
            type="button"
            className={`switch-btn ${r.is_open ? "on" : "off"}`}
            onClick={toggleOpen}
          >
            <Power size={15} />
            {r.is_open ? "Store Open" : "Store Closed"}
          </button>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={openSettings}
          >
            <Settings size={15} /> Store Settings
          </button>
        </div>
      </section>

      <div className="stats-grid">
        <div className="card stat-card">
          <div className="stat-icon">
            <TrendingUp size={22} />
          </div>
          <div>
            <div className="stat-label">Delivered Revenue</div>
            <div className="stat-val">Rs {(stats.sales || 0).toLocaleString()}</div>
          </div>
        </div>
        <div className="card stat-card">
          <div className="stat-icon amber">
            <ChefHat size={22} />
          </div>
          <div>
            <div className="stat-label">Active Queue</div>
            <div className="stat-val">{stats.active_count || 0}</div>
          </div>
        </div>
        <div className="card stat-card">
          <div className="stat-icon">
            <CheckCircle2 size={22} />
          </div>
          <div>
            <div className="stat-label">Completed Orders</div>
            <div className="stat-val">{stats.delivered_count || 0}</div>
          </div>
        </div>
        <div className="card stat-card">
          <div className="stat-icon amber">
            <Receipt size={22} />
          </div>
          <div>
            <div className="stat-label">Avg Order Value</div>
            <div className="stat-val">
              Rs {(stats.avg_order_value || 0).toLocaleString()}
            </div>
          </div>
        </div>
      </div>

      {stats.top_items?.length > 0 && (
        <div className="card" style={{ marginBottom: 20, display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
          <strong style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
            <Flame size={16} color="#f59e0b" /> Top Selling Dishes:
          </strong>
          {stats.top_items.map((ti) => (
            <span key={ti.name} className="popular-tag">
              {ti.name} ({ti.qty} sold)
            </span>
          ))}
        </div>
      )}

      <div className="owner-grid">
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <form
            className="card"
            style={{ display: "flex", flexDirection: "column", gap: 12 }}
            onSubmit={saveItem}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <h3>{item.id ? `Edit: ${item.name}` : "Add Menu Dish"}</h3>
              {item.id && (
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setItem(EMPTY_ITEM)}
                >
                  Cancel Edit
                </button>
              )}
            </div>

            <div className="form-grid-2">
              <label className="field-label">
                Dish Name
                <input
                  value={item.name}
                  onChange={(e) => setItem({ ...item, name: e.target.value })}
                  placeholder="e.g. Chicken Karahi"
                  required
                  minLength={2}
                />
              </label>
              <label className="field-label">
                Category
                <select
                  value={item.category}
                  onChange={(e) => setItem({ ...item, category: e.target.value })}
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <label className="field-label">
              Description
              <input
                value={item.description || ""}
                onChange={(e) => setItem({ ...item, description: e.target.value })}
                placeholder="Short appetizing description"
              />
            </label>

            <label className="field-label">
              Photo URL (optional)
              <input
                value={item.image_url || ""}
                onChange={(e) => setItem({ ...item, image_url: e.target.value })}
                placeholder="/images/dishes/malai-boti.svg or https://..."
              />
            </label>

            <div className="form-grid-2">
              <label className="field-label">
                Price (Rs)
                <input
                  type="number"
                  value={item.price}
                  onChange={(e) => setItem({ ...item, price: e.target.value })}
                  min={1}
                  required
                />
              </label>
              <label className="field-label">
                Stock Qty
                <input
                  type="number"
                  value={item.stock}
                  onChange={(e) => setItem({ ...item, stock: e.target.value })}
                  min={0}
                  required
                />
              </label>
            </div>

            <div className="check-row">
              <label>
                <input
                  type="checkbox"
                  checked={Boolean(item.is_veg)}
                  onChange={(e) => setItem({ ...item, is_veg: e.target.checked })}
                />
                Vegetarian
              </label>
              <label>
                <input
                  type="checkbox"
                  checked={Boolean(item.is_popular)}
                  onChange={(e) => setItem({ ...item, is_popular: e.target.checked })}
                />
                Mark Popular
              </label>
            </div>

            <button className="btn btn-primary" disabled={savingItem}>
              <Plus size={16} />
              {savingItem
                ? "Saving..."
                : item.id
                ? "Save Changes"
                : "Add Dish to Menu"}
            </button>
          </form>

          <div className="card">
            <h3 style={{ marginBottom: 10 }}>
              Menu Catalog ({data.menu.length})
            </h3>
            {data.menu.length === 0 ? (
              <p className="muted-sm">No dishes yet. Add your first item above.</p>
            ) : (
              data.menu.map((dish) => (
                <div className="menu-admin-row" key={dish.id}>
                  <div style={{ display: "flex", alignItems: "center", gap: 10, minWidth: 0 }}>
                    {dish.image_url && (
                      <FoodImage
                        src={dish.image_url}
                        alt={dish.name}
                        className="admin-dish-thumb"
                      />
                    )}
                    <div style={{ minWidth: 0 }}>
                      <div className="dish-title-row">
                        <span
                          className={`veg-dot ${dish.is_veg ? "" : "nonveg-dot"}`}
                        />
                        <strong>{dish.name}</strong>
                        <span className="popular-tag">{dish.category}</span>
                      </div>
                      <div className="muted-sm" style={{ marginTop: 3 }}>
                        Rs {dish.price.toLocaleString()} • Stock: {dish.stock}
                      </div>
                    </div>
                  </div>
                  <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
                    <button
                      type="button"
                      className={`switch-btn ${dish.is_available ? "on" : "off"}`}
                      style={{ padding: "4px 10px", fontSize: "0.75rem" }}
                      onClick={() => toggleDishAvailable(dish)}
                    >
                      {dish.is_available ? "Live" : "Paused"}
                    </button>
                    <button
                      type="button"
                      className="icon-btn"
                      onClick={() => setItem(dish)}
                      title="Edit dish"
                    >
                      <Edit3 size={14} />
                    </button>
                    <button
                      type="button"
                      className="icon-btn"
                      onClick={() => deleteDish(dish)}
                      title="Delete dish"
                    >
                      <Trash2 size={14} color="#dc2626" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <div className="portal-tabs" style={{ marginBottom: 0 }}>
            <h3>Kitchen Queue</h3>
            <div className="pill-tabs">
              <button
                type="button"
                className={`pill-tab ${queueTab === "active" ? "active" : ""}`}
                onClick={() => setQueueTab("active")}
              >
                Active <span className="count-badge">{activeOrders.length}</span>
              </button>
              <button
                type="button"
                className={`pill-tab ${queueTab === "all" ? "active" : ""}`}
                onClick={() => setQueueTab("all")}
              >
                All <span className="count-badge">{data.orders.length}</span>
              </button>
            </div>
          </div>

          {visibleOrders.length === 0 ? (
            <div className="card empty-state">
              <ChefHat size={32} />
              <h3>Kitchen is clear</h3>
              <p>New customer orders will appear here automatically.</p>
            </div>
          ) : (
            <div className="orders-list">
              {visibleOrders.map((o) => (
                <OrderCard key={o.id} order={o} perspective="owner">
                  {NEXT[o.status]?.map((nextStatus) => (
                    <button
                      key={nextStatus}
                      type="button"
                      className={`btn btn-sm ${
                        nextStatus === "rejected" ? "btn-danger" : "btn-forest"
                      }`}
                      onClick={() => moveOrder(o.id, nextStatus)}
                    >
                      Mark {nextStatus}
                    </button>
                  ))}
                </OrderCard>
              ))}
            </div>
          )}
        </div>
      </div>

      {settingsOpen && (
        <div className="modal-backdrop" onClick={() => setSettingsOpen(false)}>
          <form
            className="modal-card"
            onClick={(e) => e.stopPropagation()}
            onSubmit={saveSettings}
          >
            <div className="modal-head">
              <h3>Store Settings</h3>
              <button
                type="button"
                className="icon-btn"
                onClick={() => setSettingsOpen(false)}
              >
                <X size={18} />
              </button>
            </div>
            <div className="form-grid-2">
              <label className="field-label">
                Name
                <input
                  value={place.name}
                  onChange={(e) => setPlace({ ...place, name: e.target.value })}
                  required
                />
              </label>
              <label className="field-label">
                Cuisine
                <input
                  value={place.cuisine}
                  onChange={(e) => setPlace({ ...place, cuisine: e.target.value })}
                  required
                />
              </label>
            </div>
            <label className="field-label">
              Address
              <input
                value={place.address || ""}
                onChange={(e) => setPlace({ ...place, address: e.target.value })}
              />
            </label>
            <label className="field-label">
              Cover Photo URL (optional)
              <input
                value={place.image_url || ""}
                onChange={(e) => setPlace({ ...place, image_url: e.target.value })}
                placeholder="/images/restaurants/karachi-charcoal.svg or https://..."
              />
            </label>
            <div className="form-grid-2">
              <label className="field-label">
                Delivery Time
                <input
                  value={place.delivery_time || ""}
                  onChange={(e) =>
                    setPlace({ ...place, delivery_time: e.target.value })
                  }
                />
              </label>
              <label className="field-label">
                Promo Tag
                <input
                  value={place.promo_tag || ""}
                  onChange={(e) => setPlace({ ...place, promo_tag: e.target.value })}
                  placeholder="e.g. 10% OFF"
                />
              </label>
            </div>
            <div className="form-grid-2">
              <label className="field-label">
                Delivery Fee (Rs)
                <input
                  type="number"
                  value={place.delivery_fee}
                  onChange={(e) =>
                    setPlace({ ...place, delivery_fee: e.target.value })
                  }
                />
              </label>
              <label className="field-label">
                Min Order (Rs)
                <input
                  type="number"
                  value={place.min_order}
                  onChange={(e) => setPlace({ ...place, min_order: e.target.value })}
                />
              </label>
            </div>
            <div className="modal-actions">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setSettingsOpen(false)}
              >
                Cancel
              </button>
              <button className="btn btn-primary">Save Settings</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
