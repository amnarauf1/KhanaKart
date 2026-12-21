import { Bike, Wallet, CheckCircle2, Package, Navigation } from "lucide-react";
import { api, useLive } from "../api";
import { useToast } from "../components/Toast";
import OrderCard from "../components/OrderCard";

const NEXT = { ready: "picked_up", picked_up: "delivered" };

export default function Rider({ user }) {
  const toast = useToast();
  const { data, error, loading, load } = useLive("/rider/dashboard");

  const acceptOrder = async (oid) => {
    try {
      await api(`/rider/orders/${oid}/accept`, "PATCH");
      toast.success(`Accepted Order #${oid}! Head to the kitchen for pickup.`);
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const advanceOrder = async (oid, status) => {
    try {
      await api(`/rider/orders/${oid}`, "PATCH", { status });
      toast.success(
        status === "delivered"
          ? `Order #${oid} delivered! +Rs ${data?.payout_per_delivery || 120} earned.`
          : `Order #${oid} picked up — safe ride!`
      );
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  if (loading && !data) {
    return (
      <div className="stats-grid">
        {[1, 2, 3, 4].map((n) => (
          <div key={n} className="skeleton" style={{ height: 100 }} />
        ))}
      </div>
    );
  }

  if (error && !data) {
    return <div className="error-banner">{error}</div>;
  }

  const stats = data?.stats || {};
  const atCapacity = (stats.active_count || 0) >= (stats.max_active || 2);

  return (
    <div className="anim-in">
      <section className="cust-hero">
        <div>
          <h1>Rider Dispatch • {user?.name}</h1>
          <p>
            Accept ready orders, pick up hot from partner kitchens, and earn Rs{" "}
            {data?.payout_per_delivery || 120} per completed delivery.
          </p>
        </div>
        <span className="promo-nav-pill">
          <Bike size={16} /> Active Slots: {stats.active_count || 0} /{" "}
          {stats.max_active || 2}
        </span>
      </section>

      <div className="stats-grid">
        <div className="card stat-card">
          <div className="stat-icon amber">
            <Wallet size={22} />
          </div>
          <div>
            <div className="stat-label">Total Earnings</div>
            <div className="stat-val">Rs {(data?.earnings || 0).toLocaleString()}</div>
          </div>
        </div>
        <div className="card stat-card">
          <div className="stat-icon">
            <CheckCircle2 size={22} />
          </div>
          <div>
            <div className="stat-label">Delivered</div>
            <div className="stat-val">{stats.delivered_count || 0}</div>
          </div>
        </div>
        <div className="card stat-card">
          <div className="stat-icon amber">
            <Navigation size={22} />
          </div>
          <div>
            <div className="stat-label">Active Deliveries</div>
            <div className="stat-val">
              {stats.active_count || 0} / {stats.max_active || 2}
            </div>
          </div>
        </div>
        <div className="card stat-card">
          <div className="stat-icon">
            <Package size={22} />
          </div>
          <div>
            <div className="stat-label">Available Pickups</div>
            <div className="stat-val">{stats.available_count || 0}</div>
          </div>
        </div>
      </div>

      <div className="owner-grid">
        <section style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <h3>Ready for Pickup ({data?.available?.length || 0})</h3>
          {!data?.available?.length ? (
            <div className="card empty-state">
              <Package size={32} />
              <h3>No pickups waiting</h3>
              <p>This feed refreshes automatically every 4.5 seconds.</p>
            </div>
          ) : (
            data.available.map((o) => (
              <OrderCard key={o.id} order={o} perspective="rider">
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", width: "100%", flexWrap: "wrap", gap: 8 }}>
                  <span className="muted-sm">
                    Pickup: <strong>{o.restaurant_address || o.restaurant_name}</strong>
                  </span>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    disabled={atCapacity}
                    onClick={() => acceptOrder(o.id)}
                  >
                    {atCapacity ? "Max 2 Active" : `Accept (+Rs ${data.payout_per_delivery || 120})`}
                  </button>
                </div>
              </OrderCard>
            ))
          )}
        </section>

        <section style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <h3>My Deliveries ({data?.mine?.length || 0})</h3>
          {!data?.mine?.length ? (
            <div className="card empty-state">
              <Bike size={32} />
              <h3>No deliveries assigned</h3>
              <p>Accept an order from the ready queue to get started.</p>
            </div>
          ) : (
            data.mine.map((o) => (
              <OrderCard key={o.id} order={o} perspective="rider">
                {NEXT[o.status] && (
                  <button
                    type="button"
                    className="btn btn-forest btn-sm"
                    onClick={() => advanceOrder(o.id, NEXT[o.status])}
                  >
                    Mark {NEXT[o.status].replace("_", " ")}
                  </button>
                )}
              </OrderCard>
            ))
          )}
        </section>
      </div>
    </div>
  );
}
