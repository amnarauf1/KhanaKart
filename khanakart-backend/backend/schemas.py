from typing import Literal
from pydantic import BaseModel, EmailStr, Field


class Register(BaseModel):
    name: str = Field(min_length=2, max_length=80)
    email: EmailStr
    password: str = Field(min_length=6, max_length=60)
    role: Literal["customer", "owner", "rider"]
    phone: str | None = Field(default=None, max_length=30)


class Login(BaseModel):
    email: EmailStr
    password: str = Field(min_length=1, max_length=60)


class ProfileUpdate(BaseModel):
    name: str = Field(min_length=2, max_length=80)
    phone: str | None = Field(default=None, max_length=30)
    default_address: str | None = Field(default=None, max_length=250)


class RestaurantIn(BaseModel):
    name: str = Field(min_length=2, max_length=100)
    cuisine: str = Field(min_length=2, max_length=80)
    description: str | None = Field(default="", max_length=400)
    address: str | None = Field(default="Gulberg III, Lahore", max_length=200)
    delivery_time: str = Field(default="25-35 min", max_length=40)
    delivery_fee: int = Field(default=150, ge=0, le=2000)
    min_order: int = Field(default=300, ge=0, le=5000)
    is_open: bool = True
    promo_tag: str | None = Field(default=None, max_length=40)
    theme_color: str = Field(default="#14532d", max_length=20)
    image_url: str | None = Field(default=None, max_length=500)


class ItemIn(BaseModel):
    name: str = Field(min_length=2, max_length=100)
    description: str | None = Field(default="", max_length=300)
    category: str = Field(default="Mains", max_length=50)
    price: int = Field(gt=0, le=100000)
    stock: int = Field(ge=0, le=10000)
    is_veg: bool = False
    is_popular: bool = False
    is_available: bool = True
    image_url: str | None = Field(default=None, max_length=500)


class ItemAvailability(BaseModel):
    is_available: bool


class Line(BaseModel):
    item_id: int
    qty: int = Field(gt=0, le=20)


class PromoCheck(BaseModel):
    code: str = Field(min_length=2, max_length=30)
    subtotal: int = Field(gt=0)
    delivery_fee: int = Field(ge=0)


class OrderIn(BaseModel):
    restaurant_id: int
    address: str = Field(min_length=5, max_length=250)
    phone: str | None = Field(default=None, max_length=30)
    notes: str | None = Field(default=None, max_length=300)
    payment_method: Literal["COD", "Card", "Wallet"] = "COD"
    promo_code: str | None = Field(default=None, max_length=30)
    items: list[Line] = Field(min_length=1)


class Status(BaseModel):
    status: str


class ReviewIn(BaseModel):
    rating: int = Field(ge=1, le=5)
    review_text: str | None = Field(default=None, max_length=500)
