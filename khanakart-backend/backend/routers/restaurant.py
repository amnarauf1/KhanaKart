from collections import Counter
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import joinedload
from database import get_db
from auth import role
from orders import out, move
import models as m
import schemas

router = APIRouter(prefix="/owner", tags=["restaurant owner"])
me = role("owner")
FLOW = {"placed": ["accepted", "rejected"], "accepted": ["preparing"], "preparing": ["ready"]}


def mine(db, user) -> m.Restaurant:
    r = db.query(m.Restaurant).filter_by(owner_id=user.id).first()
    if not r:
        raise HTTPException(404, "Create your restaurant first")
    return r


def my_item(db, user, iid: int) -> m.MenuItem:
    r = mine(db, user)
    item = db.get(m.MenuItem, iid)
    if not item or item.restaurant_id != r.id:
        raise HTTPException(404, "Dish not found")
    return item


@router.post("/restaurant", status_code=201)
def create(d: schemas.RestaurantIn, user=Depends(me), db=Depends(get_db)):
    if db.query(m.Restaurant).filter_by(owner_id=user.id).first():
        raise HTTPException(409, "You already have a restaurant")
    r = m.Restaurant(owner_id=user.id, **d.model_dump())
    db.add(r)
    db.commit()
    db.refresh(r)
    return {"ok": True, "id": r.id}


@router.put("/restaurant")
def update_restaurant(d: schemas.RestaurantIn, user=Depends(me), db=Depends(get_db)):
    r = mine(db, user)
    for k, v in d.model_dump().items():
        setattr(r, k, v)
    db.commit()
    return {"ok": True}


@router.patch("/restaurant/toggle")
def toggle_open(user=Depends(me), db=Depends(get_db)):
    r = mine(db, user)
    r.is_open = not r.is_open
    db.commit()
    return {"is_open": r.is_open}


@router.get("/dashboard")
def dashboard(user=Depends(me), db=Depends(get_db)):
    r = mine(db, user)
    menu = (
        db.query(m.MenuItem)
        .filter_by(restaurant_id=r.id)
        .order_by(m.MenuItem.category.asc(), m.MenuItem.id.asc())
        .all()
    )
    orders = (
        db.query(m.Order)
        .options(joinedload(m.Order.items), joinedload(m.Order.restaurant), joinedload(m.Order.customer), joinedload(m.Order.rider))
        .filter_by(restaurant_id=r.id)
        .order_by(m.Order.id.desc())
        .all()
    )
    delivered = [o for o in orders if o.status == "delivered"]
    active = [o for o in orders if o.status in ("placed", "accepted", "preparing", "ready", "picked_up")]
    sales = sum(o.total for o in delivered)
    item_counts = Counter()
    for o in orders:
        if o.status not in ("rejected", "cancelled"):
            for line in o.items:
                item_counts[line.name] += line.qty

    return {
        "restaurant": {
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
        },
        "name": r.name,
        "menu": [
            {
                "id": i.id,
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
            for i in menu
        ],
        "orders": [out(o) for o in orders],
        "sales": sales,
        "stats": {
            "sales": sales,
            "delivered_count": len(delivered),
            "active_count": len(active),
            "total_orders": len(orders),
            "avg_order_value": round(sales / len(delivered)) if delivered else 0,
            "top_items": [{"name": k, "qty": v} for k, v in item_counts.most_common(3)],
        },
    }


@router.post("/items", status_code=201)
def add(d: schemas.ItemIn, user=Depends(me), db=Depends(get_db)):
    r = mine(db, user)
    item = m.MenuItem(restaurant_id=r.id, **d.model_dump())
    db.add(item)
    db.commit()
    return {"ok": True, "id": item.id}


@router.put("/items/{iid}")
def edit(iid: int, d: schemas.ItemIn, user=Depends(me), db=Depends(get_db)):
    item = my_item(db, user, iid)
    for k, v in d.model_dump().items():
        setattr(item, k, v)
    db.commit()
    return {"ok": True}


@router.patch("/items/{iid}/availability")
def set_availability(iid: int, d: schemas.ItemAvailability, user=Depends(me), db=Depends(get_db)):
    item = my_item(db, user, iid)
    item.is_available = d.is_available
    db.commit()
    return {"ok": True, "is_available": item.is_available}


@router.delete("/items/{iid}")
def remove(iid: int, user=Depends(me), db=Depends(get_db)):
    db.delete(my_item(db, user, iid))
    db.commit()
    return {"ok": True}


@router.patch("/orders/{oid}")
def update(oid: int, d: schemas.Status, user=Depends(me), db=Depends(get_db)):
    r = mine(db, user)
    o = db.get(m.Order, oid, with_for_update=True)
    if not o or o.restaurant_id != r.id:
        raise HTTPException(404, "Order not found")
    return move(db, o, d.status, FLOW)
