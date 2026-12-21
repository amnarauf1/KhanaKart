from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text
from database import engine, Base
import auth
from routers import customer, restaurant, rider
from seed import seed_demo_data


def sync_schema():
    """Create tables and safely add new columns if pre-existing tables lack them."""
    Base.metadata.create_all(engine)
    alters = [
        "ALTER TABLE users ADD COLUMN IF NOT EXISTS phone VARCHAR",
        "ALTER TABLE users ADD COLUMN IF NOT EXISTS default_address VARCHAR",
        "ALTER TABLE users ADD COLUMN IF NOT EXISTS created_at TIMESTAMP DEFAULT NOW()",
        "ALTER TABLE restaurants ADD COLUMN IF NOT EXISTS description TEXT DEFAULT ''",
        "ALTER TABLE restaurants ADD COLUMN IF NOT EXISTS address VARCHAR DEFAULT 'Gulberg III, Lahore'",
        "ALTER TABLE restaurants ADD COLUMN IF NOT EXISTS delivery_time VARCHAR DEFAULT '25-35 min'",
        "ALTER TABLE restaurants ADD COLUMN IF NOT EXISTS delivery_fee INTEGER DEFAULT 150",
        "ALTER TABLE restaurants ADD COLUMN IF NOT EXISTS min_order INTEGER DEFAULT 300",
        "ALTER TABLE restaurants ADD COLUMN IF NOT EXISTS is_open BOOLEAN DEFAULT TRUE",
        "ALTER TABLE restaurants ADD COLUMN IF NOT EXISTS rating DOUBLE PRECISION DEFAULT 4.7",
        "ALTER TABLE restaurants ADD COLUMN IF NOT EXISTS review_count INTEGER DEFAULT 0",
        "ALTER TABLE restaurants ADD COLUMN IF NOT EXISTS promo_tag VARCHAR",
        "ALTER TABLE restaurants ADD COLUMN IF NOT EXISTS theme_color VARCHAR DEFAULT '#14532d'",
        "ALTER TABLE restaurants ADD COLUMN IF NOT EXISTS image_url VARCHAR",
        "ALTER TABLE menu_items ADD COLUMN IF NOT EXISTS description TEXT DEFAULT ''",
        "ALTER TABLE menu_items ADD COLUMN IF NOT EXISTS category VARCHAR DEFAULT 'Mains'",
        "ALTER TABLE menu_items ADD COLUMN IF NOT EXISTS is_veg BOOLEAN DEFAULT FALSE",
        "ALTER TABLE menu_items ADD COLUMN IF NOT EXISTS is_popular BOOLEAN DEFAULT FALSE",
        "ALTER TABLE menu_items ADD COLUMN IF NOT EXISTS is_available BOOLEAN DEFAULT TRUE",
        "ALTER TABLE menu_items ADD COLUMN IF NOT EXISTS image_url VARCHAR",
        "ALTER TABLE orders ADD COLUMN IF NOT EXISTS phone VARCHAR",
        "ALTER TABLE orders ADD COLUMN IF NOT EXISTS notes TEXT",
        "ALTER TABLE orders ADD COLUMN IF NOT EXISTS payment_method VARCHAR DEFAULT 'COD'",
        "ALTER TABLE orders ADD COLUMN IF NOT EXISTS promo_code VARCHAR",
        "ALTER TABLE orders ADD COLUMN IF NOT EXISTS subtotal INTEGER DEFAULT 0",
        "ALTER TABLE orders ADD COLUMN IF NOT EXISTS delivery_fee INTEGER DEFAULT 150",
        "ALTER TABLE orders ADD COLUMN IF NOT EXISTS tax INTEGER DEFAULT 0",
        "ALTER TABLE orders ADD COLUMN IF NOT EXISTS discount INTEGER DEFAULT 0",
        "ALTER TABLE orders ADD COLUMN IF NOT EXISTS rating INTEGER",
        "ALTER TABLE orders ADD COLUMN IF NOT EXISTS review_text TEXT",
        "ALTER TABLE orders ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT NOW()",
    ]
    with engine.begin() as conn:
        for stmt in alters:
            conn.execute(text(stmt))


@asynccontextmanager
async def lifespan(_app: FastAPI):
    sync_schema()
    seed_demo_data()
    yield


app = FastAPI(title="KhanaKart API", version="2.0.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:5174",
        "http://127.0.0.1:5174",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

for r in (auth, customer, restaurant, rider):
    app.include_router(r.router)


@app.get("/health")
def health():
    return {"status": "ok", "service": "KhanaKart API"}
