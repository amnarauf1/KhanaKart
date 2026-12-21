import { useEffect, useMemo, useState } from "react";
import {
  Search,
  Star,
  Clock,
  ShoppingCart,
  ArrowLeft,
  Plus,
  Minus,
  Trash2,
  X,
  Tag,
  MapPin,
  Phone,
  Sparkles,
  CheckCircle2,
  Utensils,
  PackageCheck,
} from "lucide-react";
import { api, useLive } from "../api";
import { useToast } from "../components/Toast";
import OrderCard from "../components/OrderCard";
import FoodImage from "../components/FoodImage";

const CUISINES = ["All", "Pakistani", "Biryani", "Burgers", "Asian"];

function cuisineEmoji(cuisine = "") {
  const c = cuisine.toLowerCase();
  if (c.includes("bbq") || c.includes("pakistani")) return "🍖";
  if (c.includes("biryani") || c.includes("mughlai")) return "🍛";
  if (c.includes("burger")) return "🍔";
  if (c.includes("asian") || c.includes("wok")) return "🍜";
  return "🍽️";
}

export default function Customer({ user }) {
  const toast = useToast();
  const [tab, setTab] = useState("explore");
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [cuisine, setCuisine] = useState("All");
  const [sort, setSort] = useState("rating");
  const [onlyOpen, setOnlyOpen] = useState(false);

  const [selectedRest, setSelectedRest] = useState(null);
  const [menuData, setMenuData] = useState({ restaurant: null, items: [] });
  const [menuLoading, setMenuLoading] = useState(false);
  const [menuCategory, setMenuCategory] = useState("All");

  const [cart, setCart] = useState({});
  const [cartOpen, setCartOpen] = useState(false);
  const [address, setAddress] = useState(user?.default_address || "");
  const [phone, setPhone] = useState(user?.phone || "");
  const [notes, setNotes] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("COD");
  const [promoInput, setPromoInput] = useState("");
  const [appliedPromo, setAppliedPromo] = useState(null);
  const [placing, setPlacing] = useState(false);

  const [reviewOrder, setReviewOrder] = useState(null);
  const [ratingVal, setRatingVal] = useState(5);
  const [reviewText, setReviewText] = useState("");
  const [submittingReview, setSubmittingReview] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search), 250);
    return () => clearTimeout(t);
  }, [search]);

  useEffect(() => {
    if (!address && user?.default_address) setAddress(user.default_address);
    if (!phone && user?.phone) setPhone(user.phone);
  }, [user]);

  const query = `/restaurants?search=${encodeURIComponent(
    debouncedSearch
  )}&cuisine=${encodeURIComponent(cuisine)}&sort=${sort}&only_open=${onlyOpen}`;

  const places = useLive(query);
  const orders = useLive("/orders/mine");

  const openRestaurant = async (r) => {
    setSelectedRest(r);
    setMenuCategory("All");
    setCart({});
    setAppliedPromo(null);
    setPromoInput("");
    setMenuLoading(true);
    try {
      const data = await api(`/restaurants/${r.id}/menu`);
      setMenuData(data);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setMenuLoading(false);
    }
  };

  const adjustCart = (item, delta) => {
    setCart((prev) => {
      const next = Math.max(0, Math.min(item.stock, (prev[item.id] || 0) + delta));
      const copy = { ...prev };
      if (next === 0) delete copy[item.id];
      else copy[item.id] = next;
      return copy;
    });
    setAppliedPromo(null);
  };

  const cartLines = useMemo(() => {
    return (menuData.items || [])
      .filter((i) => cart[i.id] > 0)
      .map((i) => ({ ...i, qty: cart[i.id] }));
  }, [menuData.items, cart]);

  const cartCount = cartLines.reduce((s, l) => s + l.qty, 0);
  const subtotal = cartLines.reduce((s, l) => s + l.price * l.qty, 0);
  const activeRest = menuData.restaurant || selectedRest;
  const deliveryFee = activeRest?.delivery_fee ?? 150;
  const tax = Math.round(subtotal * 0.05);
  const discount = appliedPromo?.discount || 0;
  const grandTotal = Math.max(0, subtotal + deliveryFee + tax - discount);

  const categories = useMemo(() => {
    const cats = new Set(["All"]);
    (menuData.items || []).forEach((i) => {
      if (i.is_popular) cats.add("Popular");
      if (i.category) cats.add(i.category);
    });
    return Array.from(cats);
  }, [menuData.items]);

  const filteredMenu = useMemo(() => {
    return (menuData.items || []).filter((i) => {
      if (menuCategory === "All") return true;
      if (menuCategory === "Popular") return i.is_popular;
      return i.category === menuCategory;
    });
  }, [menuData.items, menuCategory]);

  const checkPromo = async () => {
    if (!promoInput.trim() || subtotal <= 0) return;
    try {
      const res = await api("/promo/validate", "POST", {
        code: promoInput,
        subtotal,
        delivery_fee: deliveryFee,
      });
      setAppliedPromo(res);
      toast.success(`Promo ${res.code} applied: ${res.description}`);
    } catch (err) {
      setAppliedPromo(null);
      toast.error(err.message);
    }
  };

  const checkout = async (e) => {
    e.preventDefault();
    if (!cartLines.length || !activeRest) return;
    if (subtotal < (activeRest.min_order || 0)) {
      toast.error(`Minimum order for ${activeRest.name} is Rs ${activeRest.min_order}`);
      return;
    }
    setPlacing(true);
    try {
      await api("/orders", "POST", {
        restaurant_id: activeRest.id,
        address,
        phone,
        notes,
        payment_method: paymentMethod,
        promo_code: appliedPromo?.code || null,
        items: cartLines.map((l) => ({ item_id: l.id, qty: l.qty })),
      });
      toast.success("Order placed! The kitchen has received your ticket.");
      setCart({});
      setNotes("");
      setAppliedPromo(null);
      setPromoInput("");
      setCartOpen(false);
      setSelectedRest(null);
      setTab("orders");
      orders.load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setPlacing(false);
    }
  };

  const cancelOrder = async (oid) => {
    try {
      await api(`/orders/${oid}/cancel`, "PATCH");
      toast.info(`Order #${oid} cancelled and stock restored.`);
      orders.load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const submitReview = async (e) => {
    e.preventDefault();
    if (!reviewOrder) return;
    setSubmittingReview(true);
    try {
      await api(`/orders/${reviewOrder.id}/review`, "POST", {
        rating: ratingVal,
        review_text: reviewText,
      });
      toast.success("Thanks for rating your meal!");
      setReviewOrder(null);
      setReviewText("");
      orders.load();
      places.load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSubmittingReview(false);
    }
  };

  const activeOrderCount = (orders.data || []).filter(
    (o) => !["delivered", "cancelled", "rejected"].includes(o.status)
  ).length;

  return (
    <div className="anim-in">
      <section className="cust-hero">
        <div>
          <h1>Hungry, {user?.name?.split(" ")[0] || "foodie"}?</h1>
          <p>
            Order from top-rated kitchens with live preparation updates. Try promo{" "}
            <strong>KHANA10</strong>, <strong>FREEDEL</strong>, or{" "}
            <strong>WELCOME200</strong>.
          </p>
        </div>
        <div className="pill-tabs">
          <button
            type="button"
            className={`pill-tab ${tab === "explore" ? "active" : ""}`}
            onClick={() => setTab("explore")}
          >
            <Utensils size={16} /> Explore
          </button>
          <button
            type="button"
            className={`pill-tab ${tab === "orders" ? "active" : ""}`}
            onClick={() => setTab("orders")}
          >
            <PackageCheck size={16} /> My Orders
            {activeOrderCount > 0 && (
              <span className="count-badge">{activeOrderCount}</span>
            )}
          </button>
        </div>
      </section>

      {tab === "explore" && !selectedRest && (
        <>
          <div className="toolbar">
            <div className="search-box">
              <Search size={17} />
              <input
                placeholder="Search restaurants, cuisines, or dishes..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <select
              className="sort-select"
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              aria-label="Sort restaurants"
            >
              <option value="rating">Sort: Top Rated</option>
              <option value="delivery_fee">Sort: Lowest Delivery Fee</option>
              <option value="name">Sort: Name (A–Z)</option>
            </select>

            <button
              type="button"
              className={`switch-btn ${onlyOpen ? "on" : ""}`}
              onClick={() => setOnlyOpen((v) => !v)}
            >
              {onlyOpen ? "Open Now ✓" : "All Restaurants"}
            </button>
          </div>

          <div className="chip-row">
            {CUISINES.map((c) => (
              <button
                key={c}
                type="button"
                className={`chip ${cuisine === c ? "active" : ""}`}
                onClick={() => setCuisine(c)}
              >
                {c}
              </button>
            ))}
          </div>

          {places.loading ? (
            <div className="rest-grid">
              {[1, 2, 3, 4].map((n) => (
                <div key={n} className="skeleton" />
              ))}
            </div>
          ) : places.data?.length ? (
            <div className="rest-grid">
              {places.data.map((r, idx) => (
                <button
                  key={r.id}
                  type="button"
                  className="card card-hover rest-card anim-in"
                  style={{ animationDelay: `${idx * 45}ms` }}
                  onClick={() => openRestaurant(r)}
                >
                  <div
                    className="rest-cover"
                    style={{
                      background: `linear-gradient(135deg, ${r.theme_color || "#14532d"}, #0f172a)`,
                    }}
                  >
                    <FoodImage
                      src={r.image_url}
                      alt={r.name}
                      className="rest-cover-img"
                      fallback={
                        <>
                          <div className="rest-cover-pattern" />
                          <span className="rest-cover-emoji">{cuisineEmoji(r.cuisine)}</span>
                        </>
                      }
                    />
                    <div className="rest-cover-scrim" />

                    <div className="rest-top-badges">
                      {r.promo_tag ? (
                        <span className="promo-ribbon">{r.promo_tag}</span>
                      ) : (
                        <span />
                      )}
                      <span className={`open-pill ${r.is_open ? "" : "closed-pill"}`}>
                        {r.is_open ? "Open" : "Closed"}
                      </span>
                    </div>

                    <div className="rest-rating-badge">
                      <Star size={13} fill="#fbbf24" color="#fbbf24" />
                      <span>{r.rating}</span>
                      <span style={{ opacity: 0.75 }}>({r.review_count})</span>
                    </div>
                  </div>

                  <div className="rest-body">
                    <h3>{r.name}</h3>
                    <div className="rest-cuisine">{r.cuisine}</div>
                    <p className="rest-desc">{r.description || r.address}</p>
                    <div className="rest-footer">
                      <span>
                        <Clock size={12} style={{ verticalAlign: "-1px" }} />{" "}
                        {r.delivery_time}
                      </span>
                      <span>Delivery Rs {r.delivery_fee}</span>
                      <span>Min Rs {r.min_order}</span>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          ) : (
            <div className="card empty-state">
              <Utensils size={34} />
              <h3>No restaurants matched your search</h3>
              <p>Try clearing your search or switching cuisine filters.</p>
            </div>
          )}
        </>
      )}

      {tab === "explore" && selectedRest && (
        <section className="anim-in">
          <div className="card menu-header-card">
            <div className="menu-header-main">
              {activeRest?.image_url && (
                <FoodImage
                  src={activeRest.image_url}
                  alt={activeRest.name}
                  className="menu-rest-photo"
                />
              )}
              <div>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => {
                    setSelectedRest(null);
                    setCart({});
                  }}
                >
                  <ArrowLeft size={15} /> Back to Restaurants
                </button>
                <h2 style={{ marginTop: 12, fontSize: "1.6rem" }}>
                  {activeRest?.name}
                </h2>
                <p className="muted-sm" style={{ marginTop: 4 }}>
                  {activeRest?.cuisine} • {activeRest?.address} •{" "}
                  {activeRest?.delivery_time} • Min order Rs {activeRest?.min_order}
                </p>
                {activeRest?.description && (
                  <p style={{ marginTop: 8, fontSize: "0.9rem" }}>
                    {activeRest.description}
                  </p>
                )}
              </div>
            </div>

            <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
              <span className="rated-badge">
                <Star size={14} fill="#f59e0b" color="#f59e0b" />
                {activeRest?.rating} ({activeRest?.review_count} reviews)
              </span>
              {!activeRest?.is_open && (
                <span className="open-pill closed-pill">Currently Closed</span>
              )}
            </div>
          </div>

          <div className="chip-row">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                className={`chip ${menuCategory === cat ? "active" : ""}`}
                onClick={() => setMenuCategory(cat)}
              >
                {cat}
              </button>
            ))}
          </div>

          {menuLoading ? (
            <div className="menu-grid">
              {[1, 2, 3, 4].map((n) => (
                <div key={n} className="skeleton" style={{ height: 120 }} />
              ))}
            </div>
          ) : (
            <div className="menu-grid">
              {filteredMenu.map((item) => {
                const qty = cart[item.id] || 0;
                const soldOut = !item.is_available || item.stock <= 0 || !activeRest?.is_open;
                return (
                  <div
                    key={item.id}
                    className={`card card-hover dish-card ${soldOut ? "unavailable" : ""}`}
                  >
                    <div className="dish-thumb-wrap">
                      <FoodImage
                        src={item.image_url}
                        alt={item.name}
                        className="dish-thumb"
                        fallback={
                          <div className="dish-thumb-fallback">
                            <Utensils size={20} />
                          </div>
                        }
                      />
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div className="dish-title-row">
                        <span
                          className={`veg-dot ${item.is_veg ? "" : "nonveg-dot"}`}
                          title={item.is_veg ? "Vegetarian" : "Non-Vegetarian"}
                        />
                        <strong>{item.name}</strong>
                        {item.is_popular && <span className="popular-tag">Popular</span>}
                      </div>
                      {item.description && (
                        <p className="dish-desc">{item.description}</p>
                      )}
                      <div className="dish-price-row">
                        <span className="dish-price">
                          Rs {item.price.toLocaleString()}
                        </span>
                        {!item.is_available ? (
                          <span className="stock-warn">Unavailable</span>
                        ) : item.stock <= 0 ? (
                          <span className="stock-warn">Sold Out</span>
                        ) : item.stock <= 5 ? (
                          <span className="stock-warn">Only {item.stock} left</span>
                        ) : null}
                      </div>
                    </div>

                    <div className="qty-control">
                      <button
                        type="button"
                        disabled={qty <= 0}
                        onClick={() => adjustCart(item, -1)}
                        aria-label={`Remove one ${item.name}`}
                      >
                        <Minus size={14} />
                      </button>
                      <span className="qty-num">{qty}</span>
                      <button
                        type="button"
                        disabled={soldOut || qty >= item.stock}
                        onClick={() => adjustCart(item, 1)}
                        aria-label={`Add one ${item.name}`}
                      >
                        <Plus size={14} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {cartCount > 0 && (
            <button
              type="button"
              className="floating-cart-btn"
              onClick={() => setCartOpen(true)}
            >
              <ShoppingCart size={18} />
              <span>View Cart</span>
              <span className="cart-count-pill">
                {cartCount} • Rs {subtotal.toLocaleString()}
              </span>
            </button>
          )}
        </section>
      )}

      {tab === "orders" && (
        <section className="orders-list anim-in">
          {orders.loading && !orders.data ? (
            <div className="skeleton" />
          ) : orders.data?.length ? (
            orders.data.map((o) => (
              <OrderCard key={o.id} order={o} perspective="customer">
                {o.status === "placed" && (
                  <button
                    type="button"
                    className="btn btn-danger btn-sm"
                    onClick={() => cancelOrder(o.id)}
                  >
                    Cancel Order
                  </button>
                )}
                {o.status === "delivered" && !o.rating && (
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => {
                      setReviewOrder(o);
                      setRatingVal(5);
                      setReviewText("");
                    }}
                  >
                    <Star size={14} /> Rate & Review
                  </button>
                )}
              </OrderCard>
            ))
          ) : (
            <div className="card empty-state">
              <ShoppingCart size={34} />
              <h3>No orders yet</h3>
              <p>Browse our restaurants and place your first order!</p>
              <button
                type="button"
                className="btn btn-forest"
                onClick={() => setTab("explore")}
              >
                Explore Restaurants
              </button>
            </div>
          )}
        </section>
      )}

      {cartOpen && (
        <div className="drawer-backdrop" onClick={() => setCartOpen(false)}>
          <form
            className="drawer-panel"
            onClick={(e) => e.stopPropagation()}
            onSubmit={checkout}
          >
            <div className="drawer-head">
              <div>
                <h3>Your Cart</h3>
                <span className="muted-sm">{activeRest?.name}</span>
              </div>
              <button
                type="button"
                className="icon-btn"
                onClick={() => setCartOpen(false)}
              >
                <X size={18} />
              </button>
            </div>

            <div className="drawer-body">
              {cartLines.map((line) => (
                <div
                  key={line.id}
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: 10,
                    paddingBottom: 10,
                    borderBottom: "1px solid var(--border)",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: 10, minWidth: 0 }}>
                    {line.image_url && (
                      <FoodImage
                        src={line.image_url}
                        alt={line.name}
                        className="cart-thumb"
                      />
                    )}
                    <div>
                      <strong>{line.name}</strong>
                      <div className="muted-sm">
                        Rs {line.price.toLocaleString()} each
                      </div>
                    </div>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <div className="qty-control">
                      <button
                        type="button"
                        onClick={() => adjustCart(line, -1)}
                      >
                        <Minus size={13} />
                      </button>
                      <span className="qty-num">{line.qty}</span>
                      <button
                        type="button"
                        disabled={line.qty >= line.stock}
                        onClick={() => adjustCart(line, 1)}
                      >
                        <Plus size={13} />
                      </button>
                    </div>
                    <button
                      type="button"
                      className="icon-btn"
                      onClick={() => adjustCart(line, -line.qty)}
                      title="Remove item"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              ))}

              <label className="field-label">
                Delivery Address
                <div className="input-icon-wrap">
                  <MapPin size={15} className="lead" />
                  <input
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="House, street, sector, city"
                    required
                    minLength={5}
                  />
                </div>
              </label>

              <label className="field-label">
                Contact Phone
                <div className="input-icon-wrap">
                  <Phone size={15} className="lead" />
                  <input
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+92 300 0000000"
                  />
                </div>
              </label>

              <label className="field-label">
                Payment Method
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                >
                  <option value="COD">Cash on Delivery (COD)</option>
                  <option value="Card">Debit / Credit Card</option>
                  <option value="Wallet">KhanaPay Wallet</option>
                </select>
              </label>

              <label className="field-label">
                Kitchen / Rider Notes (optional)
                <input
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="e.g. Ring the bell, extra mint chutney"
                />
              </label>

              <div className="field-label">
                <span>Promo Code</span>
                <div className="promo-row">
                  <div className="input-icon-wrap" style={{ flex: 1 }}>
                    <Tag size={15} className="lead" />
                    <input
                      value={promoInput}
                      onChange={(e) => setPromoInput(e.target.value)}
                      placeholder="KHANA10 / FREEDEL / WELCOME200"
                    />
                  </div>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={checkPromo}
                  >
                    Apply
                  </button>
                </div>
                {appliedPromo && (
                  <span style={{ color: "#15803d", fontSize: "0.78rem" }}>
                    <Sparkles size={12} /> {appliedPromo.code}:{" "}
                    {appliedPromo.description}
                  </span>
                )}
              </div>

              <div className="receipt-box">
                <div className="receipt-line">
                  <span>Subtotal</span>
                  <span>Rs {subtotal.toLocaleString()}</span>
                </div>
                <div className="receipt-line">
                  <span>Delivery Fee</span>
                  <span>Rs {deliveryFee.toLocaleString()}</span>
                </div>
                <div className="receipt-line">
                  <span>Tax (5%)</span>
                  <span>Rs {tax.toLocaleString()}</span>
                </div>
                {discount > 0 && (
                  <div className="receipt-line" style={{ color: "#15803d" }}>
                    <span>Promo Discount</span>
                    <span>− Rs {discount.toLocaleString()}</span>
                  </div>
                )}
                <div className="receipt-total">
                  <span>Total Payable</span>
                  <span>Rs {grandTotal.toLocaleString()}</span>
                </div>
              </div>
            </div>

            <div className="drawer-foot">
              {subtotal < (activeRest?.min_order || 0) && (
                <p
                  className="stock-warn"
                  style={{ marginBottom: 8, textAlign: "center" }}
                >
                  Add Rs {(activeRest.min_order - subtotal).toLocaleString()} more
                  to meet minimum order (Rs {activeRest.min_order})
                </p>
              )}
              <button
                className="btn btn-primary btn-full"
                disabled={
                  placing ||
                  !cartLines.length ||
                  subtotal < (activeRest?.min_order || 0)
                }
              >
                <CheckCircle2 size={17} />
                {placing
                  ? "Placing Order..."
                  : `Place Order • Rs ${grandTotal.toLocaleString()}`}
              </button>
            </div>
          </form>
        </div>
      )}

      {reviewOrder && (
        <div className="modal-backdrop" onClick={() => setReviewOrder(null)}>
          <form
            className="modal-card"
            onClick={(e) => e.stopPropagation()}
            onSubmit={submitReview}
          >
            <div className="modal-head">
              <h3>Rate Order #{reviewOrder.id}</h3>
              <button
                type="button"
                className="icon-btn"
                onClick={() => setReviewOrder(null)}
              >
                <X size={18} />
              </button>
            </div>
            <p className="muted-sm">
              How was your food from <strong>{reviewOrder.restaurant_name}</strong>?
            </p>
            <div className="star-picker">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  className="star-btn"
                  onClick={() => setRatingVal(n)}
                >
                  <Star
                    size={28}
                    fill={n <= ratingVal ? "#f59e0b" : "none"}
                    color={n <= ratingVal ? "#f59e0b" : "#94a3b8"}
                  />
                </button>
              ))}
            </div>
            <label className="field-label">
              Review (optional)
              <textarea
                rows={3}
                value={reviewText}
                onChange={(e) => setReviewText(e.target.value)}
                placeholder="Share what you loved about the meal..."
              />
            </label>
            <div className="modal-actions">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setReviewOrder(null)}
              >
                Cancel
              </button>
              <button className="btn btn-primary" disabled={submittingReview}>
                {submittingReview ? "Submitting..." : "Submit Review"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
