import {
  Clock,
  MapPin,
  CreditCard,
  Banknote,
  Wallet,
  Check,
  XCircle,
  Star,
  User,
  Bike,
  Utensils,
} from "lucide-react";

const STEPS = [
  { key: "placed", label: "Placed" },
  { key: "accepted", label: "Accepted" },
  { key: "preparing", label: "Preparing" },
  { key: "ready", label: "Ready" },
  { key: "picked_up", label: "On Way" },
  { key: "delivered", label: "Delivered" },
];

const PAY_ICON = {
  COD: <Banknote size={14} />,
  Card: <CreditCard size={14} />,
  Wallet: <Wallet size={14} />,
};

function formatTime(iso) {
  if (!iso) return "";
  try {
    return new Date(iso).toLocaleString([], {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "";
  }
}

export default function OrderCard({ order, perspective = "customer", children }) {
  const isTerminalFail = order.status === "cancelled" || order.status === "rejected";
  const stepIndex = STEPS.findIndex((s) => s.key === order.status);

  return (
    <article className="card order-card">
      <div className="order-head">
        <div>
          <div className="order-title-row">
            <span className="order-id">Order #{order.id}</span>
            <span className={`status-pill status-${order.status}`}>
              {order.status.replace("_", " ")}
            </span>
          </div>
          <div className="order-meta">
            <span className="meta-chip">
              <Utensils size={13} />
              {order.restaurant_name}
            </span>
            {perspective !== "customer" && (
              <span className="meta-chip">
                <User size={13} />
                {order.customer_name}
              </span>
            )}
            {order.rider_name && (
              <span className="meta-chip">
                <Bike size={13} />
                {order.rider_name}
              </span>
            )}
            {order.created_at && (
              <span className="meta-chip">
                <Clock size={13} />
                {formatTime(order.created_at)}
              </span>
            )}
          </div>
        </div>
        <div className="order-price-box">
          <div className="order-total">Rs {order.total?.toLocaleString()}</div>
          <div className="pay-badge">
            {PAY_ICON[order.payment_method] || PAY_ICON.COD}
            <span>{order.payment_method || "COD"}</span>
          </div>
        </div>
      </div>

      {isTerminalFail ? (
        <div className="order-cancelled-banner">
          <XCircle size={16} />
          <span>
            This order was {order.status}. Stock has been restored to the kitchen.
          </span>
        </div>
      ) : (
        <div className="stepper" aria-label="Order progress">
          {STEPS.map((step, idx) => {
            const done = idx < stepIndex || order.status === "delivered";
            const active = idx === stepIndex && order.status !== "delivered";
            return (
              <div
                key={step.key}
                className={`step ${done ? "done" : ""} ${active ? "active" : ""}`}
              >
                <div className="step-dot">
                  {done ? <Check size={11} strokeWidth={3} /> : idx + 1}
                </div>
                <span className="step-label">{step.label}</span>
              </div>
            );
          })}
        </div>
      )}

      <div className="order-items-box">
        {order.item_details?.length ? (
          <ul className="order-lines">
            {order.item_details.map((line, i) => (
              <li key={i}>
                <span>
                  <strong>{line.qty}×</strong> {line.name}
                </span>
                <span>Rs {(line.price * line.qty).toLocaleString()}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="muted-sm">{order.items?.join(", ")}</p>
        )}

        {(order.discount > 0 || order.promo_code) && (
          <div className="order-discount-line">
            <span>Promo ({order.promo_code})</span>
            <span>− Rs {order.discount.toLocaleString()}</span>
          </div>
        )}
      </div>

      <div className="order-footer-info">
        <div className="address-line">
          <MapPin size={14} />
          <span>{order.address}</span>
          {order.phone && <span className="phone-tag">• {order.phone}</span>}
        </div>
        {order.notes && <p className="order-notes">Note: “{order.notes}”</p>}
        {order.rating && (
          <div className="rated-badge">
            <Star size={14} fill="#f59e0b" color="#f59e0b" />
            <span>Rated {order.rating}/5</span>
            {order.review_text && <span className="review-quote">“{order.review_text}”</span>}
          </div>
        )}
      </div>

      {children && <div className="order-actions">{children}</div>}
    </article>
  );
}
