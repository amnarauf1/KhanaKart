from collections import defaultdict
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import joinedload
from database import get_db
from auth import role
from orders import out, move, compute_promo
import models as m
import schemas

router = APIRouter(tags=["customer"])
me = role("customer")


def serialize_restaurant(r: m.Restaurant):
    return {
        "id": r.id,
        "name": r.name,
        "cuisine": r.cuisine,
        "description": r.description,
        "address": r.address,
        "delivery_time": r.delivery_time,
        "delivery_fee": r.delivery_fee,
        "min_order": r.min_order,
        "is_open": r.is_open,
        "rating": round(r.rating or 4.7, 1),
        "review_count": r.review_count or 0,
        "promo_tag": r.promo_tag,
        "theme_color": r.theme_color,
        "image_url": r.image_url,
    }


@router.get("/restaurants")
def restaurants(
    search: str = "",
    cuisine: str = "",
    sort: str = "rating",
    only_open: bool = False,
    db=Depends(get_db),
):
    q = db.query(m.Restaurant)
    if search.strip():
        term = f"%{search.strip()}%"
        q = q.filter(
            m.Restaurant.name.ilike(term)
            | m.Restaurant.cuisine.ilike(term)
            | m.Restaurant.description.ilike(term)
        )
    if cuisine.strip() and cuisine.strip().lower() != "all":
        q = q.filter(m.Restaurant.cuisine.ilike(f"%{cuisine.strip()}%"))
    if only_open:
        q = q.filter(m.Restaurant.is_open.is_(True))

    if sort == "delivery_fee":
        q = q.order_by(m.Restaurant.is_open.desc(), m.Restaurant.delivery_fee.asc(), m.Restaurant.rating.desc())
    elif sort == "name":
        q = q.order_by(m.Restaurant.is_open.desc(), m.Restaurant.name.asc())
    else:
        q = q.order_by(m.Restaurant.is_open.desc(), m.Restaurant.rating.desc(), m.Restaurant.id.asc())

    return [serialize_restaurant(r) for r in q.all()]


@router.get("/restaurants/{rid}/menu")
def menu(rid: int, db=Depends(get_db)):
    restaurant = db.get(m.Restaurant, rid)
    if not restaurant:
        raise HTTPException(404, "Restaurant not found")
    items = (
        db.query(m.MenuItem)
        .filter_by(restaurant_id=rid)
        .order_by(m.MenuItem.is_popular.desc(), m.MenuItem.category.asc(), m.MenuItem.id.asc())
        .all()
    )
    return {
        "restaurant": serialize_restaurant(restaurant),
        "items": [
            {
                "id": i.id,
                "restaurant_id": i.restaurant_id,
                "name": i.name,
                "description": i.description,
                "category": i.category,
                "price": i.price,
                "stock": i.stock,
                "is_veg": i.is_veg,
                "is_popular": i.is_popular,
                "is_available": i.is_available,
                "image_url": i.image_url,
            }
            for i in items
        ],
    }


@router.post("/promo/validate")
def validate_promo(d: schemas.PromoCheck, user=Depends(me)):
    code, discount, description = compute_promo(d.code, d.subtotal, d.delivery_fee)
    return {"code": code, "discount": discount, "description": description}


@router.post("/orders", status_code=201)
def place(d: schemas.OrderIn, user=Depends(me), db=Depends(get_db)):
    restaurant = db.get(m.Restaurant, d.restaurant_id)
    if not restaurant:
        raise HTTPException(404, "Restaurant not found")
    if not restaurant.is_open:
        raise HTTPException(409, f"{restaurant.name} is currently closed")

    merged_qty: dict[int, int] = defaultdict(int)
    for line in d.items:
        merged_qty[line.item_id] += line.qty
        if merged_qty[line.item_id] > 20:
            raise HTTPException(400, "Maximum 20 units per dish allowed in one order")

    lines, subtotal = [], 0
    for item_id in sorted(merged_qty):
        qty = merged_qty[item_id]
        item = db.get(m.MenuItem, item_id, with_for_update=True)
        if not item or item.restaurant_id != d.restaurant_id:
            raise HTTPException(404, "Dish not found in this restaurant")
        if not item.is_available:
            raise HTTPException(409, f"{item.name} is currently unavailable")
        if item.stock < qty:
            raise HTTPException(409, f"Only {item.stock} left of {item.name}")
        item.stock -= qty
        subtotal += item.price * qty
        lines.append(m.OrderItem(item_id=item.id, name=item.name, price=item.price, qty=qty))

    if subtotal < restaurant.min_order:
        raise HTTPException(400, f"Minimum order for {restaurant.name} is Rs {restaurant.min_order}")

    delivery_fee = restaurant.delivery_fee
    promo_code, discount, _ = compute_promo(d.promo_code, subtotal, delivery_fee)
    tax = round(subtotal * 0.05)
    total = max(0, subtotal + delivery_fee + tax - discount)

    o = m.Order(
        customer_id=user.id,
        restaurant_id=d.restaurant_id,
        address=d.address.strip(),
        phone=d.phone.strip() if d.phone else user.phone,
        notes=d.notes.strip() if d.notes else None,
        payment_method=d.payment_method,
        promo_code=promo_code,
        subtotal=subtotal,
        delivery_fee=delivery_fee,
        tax=tax,
        discount=discount,
        total=total,
        items=lines,
    )
    if not user.default_address:
        user.default_address = d.address.strip()
    if d.phone and not user.phone:
        user.phone = d.phone.strip()

    db.add(o)
    db.commit()
    db.refresh(o)
    return out(o)


@router.get("/orders/mine")
def mine(user=Depends(me), db=Depends(get_db)):
    orders = (
        db.query(m.Order)
        .options(joinedload(m.Order.items), joinedload(m.Order.restaurant), joinedload(m.Order.rider), joinedload(m.Order.customer))
        .filter_by(customer_id=user.id)
        .order_by(m.Order.id.desc())
        .all()
    )
    return [out(o) for o in orders]


@router.patch("/orders/{oid}/cancel")
def cancel(oid: int, user=Depends(me), db=Depends(get_db)):
    o = db.get(m.Order, oid, with_for_update=True)
    if not o or o.customer_id != user.id:
        raise HTTPException(404, "Order not found")
    return move(db, o, "cancelled", {"placed": ["cancelled"]})


@router.post("/orders/{oid}/review")
def review_order(oid: int, d: schemas.ReviewIn, user=Depends(me), db=Depends(get_db)):
    o = db.get(m.Order, oid, with_for_update=True)
    if not o or o.customer_id != user.id:
        raise HTTPException(404, "Order not found")
    if o.status != "delivered":
        raise HTTPException(409, "You can review an order once it is delivered")
    if o.rating is not None:
        raise HTTPException(409, "You have already reviewed this order")

    restaurant = db.get(m.Restaurant, o.restaurant_id, with_for_update=True)
    o.rating = d.rating
    o.review_text = d.review_text.strip() if d.review_text else None
    if restaurant:
        prev_count = restaurant.review_count or 0
        prev_total = (restaurant.rating or 4.7) * prev_count
        new_count = prev_count + 1
        restaurant.review_count = new_count
        restaurant.rating = round((prev_total + d.rating) / new_count, 2)

    db.commit()
    db.refresh(o)
    return out(o)
