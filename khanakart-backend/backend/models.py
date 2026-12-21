from datetime import datetime
from sqlalchemy import ForeignKey, func, Text
from sqlalchemy.orm import Mapped, mapped_column as col, relationship
from database import Base


class User(Base):
    __tablename__ = "users"
    id: Mapped[int] = col(primary_key=True)
    name: Mapped[str]
    email: Mapped[str] = col(unique=True, index=True)
    password: Mapped[str]
    role: Mapped[str]
    phone: Mapped[str | None] = col(default=None)
    default_address: Mapped[str | None] = col(default=None)
    created_at: Mapped[datetime] = col(server_default=func.now())


class Restaurant(Base):
    __tablename__ = "restaurants"
    id: Mapped[int] = col(primary_key=True)
    owner_id: Mapped[int] = col(ForeignKey("users.id"), unique=True)
    name: Mapped[str]
    cuisine: Mapped[str]
    description: Mapped[str | None] = col(Text, default="")
    address: Mapped[str | None] = col(default="Gulberg III, Lahore")
    delivery_time: Mapped[str] = col(default="25-35 min")
    delivery_fee: Mapped[int] = col(default=150)
    min_order: Mapped[int] = col(default=300)
    is_open: Mapped[bool] = col(default=True)
    rating: Mapped[float] = col(default=4.7)
    review_count: Mapped[int] = col(default=0)
    promo_tag: Mapped[str | None] = col(default=None)
    theme_color: Mapped[str] = col(default="#14532d")
    image_url: Mapped[str | None] = col(default=None)
    menu_items: Mapped[list["MenuItem"]] = relationship(back_populates="restaurant", cascade="all, delete-orphan")


class MenuItem(Base):
    __tablename__ = "menu_items"
    id: Mapped[int] = col(primary_key=True)
    restaurant_id: Mapped[int] = col(ForeignKey("restaurants.id"), index=True)
    name: Mapped[str]
    description: Mapped[str | None] = col(Text, default="")
    category: Mapped[str] = col(default="Mains")
    price: Mapped[int]
    stock: Mapped[int]
    is_veg: Mapped[bool] = col(default=False)
    is_popular: Mapped[bool] = col(default=False)
    is_available: Mapped[bool] = col(default=True)
    image_url: Mapped[str | None] = col(default=None)
    restaurant: Mapped["Restaurant"] = relationship(back_populates="menu_items")


class Order(Base):
    __tablename__ = "orders"
    id: Mapped[int] = col(primary_key=True)
    customer_id: Mapped[int] = col(ForeignKey("users.id"), index=True)
    restaurant_id: Mapped[int] = col(ForeignKey("restaurants.id"), index=True)
    rider_id: Mapped[int | None] = col(ForeignKey("users.id"), index=True)
    status: Mapped[str] = col(default="placed", index=True)
    address: Mapped[str]
    phone: Mapped[str | None] = col(default=None)
    notes: Mapped[str | None] = col(Text, default=None)
    payment_method: Mapped[str] = col(default="COD")
    promo_code: Mapped[str | None] = col(default=None)
    subtotal: Mapped[int] = col(default=0)
    delivery_fee: Mapped[int] = col(default=150)
    tax: Mapped[int] = col(default=0)
    discount: Mapped[int] = col(default=0)
    total: Mapped[int]
    rating: Mapped[int | None] = col(default=None)
    review_text: Mapped[str | None] = col(Text, default=None)
    created_at: Mapped[datetime] = col(server_default=func.now())
    updated_at: Mapped[datetime] = col(server_default=func.now(), onupdate=func.now())

    items: Mapped[list["OrderItem"]] = relationship(cascade="all, delete-orphan")
    restaurant: Mapped["Restaurant"] = relationship(foreign_keys=[restaurant_id])
    customer: Mapped["User"] = relationship(foreign_keys=[customer_id])
    rider: Mapped["User | None"] = relationship(foreign_keys=[rider_id])


class OrderItem(Base):
    __tablename__ = "order_items"
    id: Mapped[int] = col(primary_key=True)
    order_id: Mapped[int] = col(ForeignKey("orders.id"), index=True)
    item_id: Mapped[int]  # snapshot: keeps history even if dish is deleted
    name: Mapped[str]
    price: Mapped[int]
    qty: Mapped[int]
