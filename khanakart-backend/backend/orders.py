from datetime import datetime, timezone
from fastapi import HTTPException
import models


def out(o: models.Order):
    return {
        "id": o.id,
        "status": o.status,
        "address": o.address,
        "phone": o.phone,
        "notes": o.notes,
        "payment_method": o.payment_method,
        "promo_code": o.promo_code,
        "subtotal": o.subtotal,
        "delivery_fee": o.delivery_fee,
        "tax": o.tax,
        "discount": o.discount,
        "total": o.total,
        "rating": o.rating,
        "review_text": o.review_text,
        "restaurant_id": o.restaurant_id,
        "restaurant_name": o.restaurant.name if o.restaurant else "Restaurant",
        "restaurant_cuisine": o.restaurant.cuisine if o.restaurant else "",
        "restaurant_address": o.restaurant.address if o.restaurant else "",
        "customer_name": o.customer.name if o.customer else "Customer",
        "rider_name": o.rider.name if o.rider else None,
        "created_at": o.created_at.isoformat() if o.created_at else None,
        "items": [f"{i.qty} x {i.name}" for i in o.items],
        "item_details": [
            {"item_id": i.item_id, "name": i.name, "price": i.price, "qty": i.qty}
            for i in o.items
        ],
    }


def compute_promo(code: str | None, subtotal: int, delivery_fee: int) -> tuple[str | None, int, str | None]:
    """Validate promo code and return (normalized_code, discount_amount, description)."""
    if not code or not code.strip():
        return None, 0, None
    c = code.strip().upper()
    if c == "KHANA10":
        return c, min(300, round(subtotal * 0.10)), "10% off (up to Rs 300)"
    if c == "FREEDEL":
        return c, delivery_fee, "Free delivery applied"
    if c == "WELCOME200":
        if subtotal < 1000:
            raise HTTPException(400, "WELCOME200 requires a minimum subtotal of Rs 1,000")
        return c, 200, "Rs 200 welcome discount"
    raise HTTPException(400, "Invalid promo code. Try KHANA10, FREEDEL, or WELCOME200")


def move(db, o: models.Order, new: str, allowed: dict[str, list[str]]):
    """State machine: allowed maps current status -> statuses it may become."""
    if new not in allowed.get(o.status, []):
        raise HTTPException(409, f"Cannot change order from '{o.status}' to '{new}'")
    if new in ("rejected", "cancelled"):
        for line in o.items:
            item = db.get(models.MenuItem, line.item_id, with_for_update=True)
            if item:
                item.stock += line.qty
    o.status = new
    o.updated_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(o)
    return out(o)
