from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import joinedload
from database import get_db
from auth import role
from orders import out, move
import models as m
import schemas

router = APIRouter(prefix="/rider", tags=["rider"])
me = role("rider")
PAYOUT_PER_DELIVERY = 120


@router.get("/dashboard")
def dashboard(user=Depends(me), db=Depends(get_db)):
    free = (
        db.query(m.Order)
        .options(joinedload(m.Order.items), joinedload(m.Order.restaurant), joinedload(m.Order.customer), joinedload(m.Order.rider))
        .filter_by(status="ready", rider_id=None)
        .order_by(m.Order.id.asc())
        .all()
    )
    own = (
        db.query(m.Order)
        .options(joinedload(m.Order.items), joinedload(m.Order.restaurant), joinedload(m.Order.customer), joinedload(m.Order.rider))
        .filter_by(rider_id=user.id)
        .order_by(m.Order.id.desc())
        .all()
    )
    done = sum(o.status == "delivered" for o in own)
    active = sum(o.status in ("ready", "picked_up") for o in own)
    return {
        "available": [out(o) for o in free],
        "mine": [out(o) for o in own],
        "earnings": done * PAYOUT_PER_DELIVERY,
        "payout_per_delivery": PAYOUT_PER_DELIVERY,
        "stats": {
            "earnings": done * PAYOUT_PER_DELIVERY,
            "delivered_count": done,
            "active_count": active,
            "max_active": 2,
            "available_count": len(free),
        },
    }


@router.patch("/orders/{oid}/accept")
def accept(oid: int, user=Depends(me), db=Depends(get_db)):
    db.get(m.User, user.id, with_for_update=True, populate_existing=True)
    active = (
        db.query(m.Order)
        .filter(m.Order.rider_id == user.id, m.Order.status.in_(["ready", "picked_up"]))
        .count()
    )
    if active >= 2:
        raise HTTPException(409, "You already have 2 active deliveries")
    o = db.get(m.Order, oid, with_for_update=True)
    if not o or o.status != "ready" or o.rider_id is not None:
        raise HTTPException(409, "Order is no longer available")
    o.rider_id = user.id
    db.commit()
    db.refresh(o)
    return out(o)


@router.patch("/orders/{oid}")
def update(oid: int, d: schemas.Status, user=Depends(me), db=Depends(get_db)):
    o = db.get(m.Order, oid, with_for_update=True)
    if not o or o.rider_id != user.id:
        raise HTTPException(404, "Order not found")
    return move(db, o, d.status, {"ready": ["picked_up"], "picked_up": ["delivered"]})
