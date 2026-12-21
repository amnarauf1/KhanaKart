import bcrypt
import models as m
from database import Session


RESTAURANT_IMAGES = {
    "Karachi Charcoal & Karahi": "/images/restaurants/karachi-charcoal.svg",
    "Saffron & Clay": "/images/restaurants/saffron-clay.svg",
    "Verde Artisanal Kitchen": "/images/restaurants/verde-kitchen.svg",
    "Seoul Street Wok": "/images/restaurants/seoul-wok.svg",
}

DISH_IMAGES = {
    "Smoked Chicken Malai Boti": "/images/dishes/malai-boti.svg",
    "Special Mutton Peshawari Karahi": "/images/dishes/peshawari-karahi.svg",
    "Chicken Makhani Handi": "/images/dishes/makhani-handi.svg",
    "Roghni Garlic Naan": "/images/dishes/roghni-naan.svg",
    "Mint Margarita": "/images/dishes/mint-margarita.svg",
    "Royal Sindhi Chicken Biryani": "/images/dishes/sindhi-biryani.svg",
    "Mutton Dum Pukht Biryani": "/images/dishes/dum-biryani.svg",
    "Paneer & Vegetable Pulao": "/images/dishes/paneer-pulao.svg",
    "Burani Raita & Kachumber": "/images/dishes/raita-kachumber.svg",
    "Shahi Tukray": "/images/dishes/shahi-tukray.svg",
    "Double Oklahoma Smash Burger": "/images/dishes/smash-burger.svg",
    "Nashville Crispy Chicken Brioche": "/images/dishes/nashville-chicken.svg",
    "Avocado Harvest Quinoa Bowl": "/images/dishes/quinoa-bowl.svg",
    "Truffle Parmesan Fries": "/images/dishes/truffle-fries.svg",
    "Belgian Dark Chocolate Shake": "/images/dishes/chocolate-shake.svg",
    "Gochujang Glazed Wings (6 pcs)": "/images/dishes/gochujang-wings.svg",
    "Wok-Charred Beef Chow Mein": "/images/dishes/beef-chow-mein.svg",
    "Crispy Tofu Kung Pao": "/images/dishes/tofu-kung-pao.svg",
    "Steamed Chicken Bao (2 pcs)": "/images/dishes/chicken-bao.svg",
    "Peach Iced Oolong Tea": "/images/dishes/peach-oolong.svg",
}


def hash_pw(pw: str) -> str:
    return bcrypt.hashpw(pw.encode(), bcrypt.gensalt()).decode()


def backfill_sample_images(db):
    """Ensure existing seeded restaurants and dishes have sample photos."""
    updated = False
    for r in db.query(m.Restaurant).all():
        if not r.image_url and r.name in RESTAURANT_IMAGES:
            r.image_url = RESTAURANT_IMAGES[r.name]
            updated = True
    for item in db.query(m.MenuItem).all():
        if not item.image_url and item.name in DISH_IMAGES:
            item.image_url = DISH_IMAGES[item.name]
            updated = True
    if updated:
        db.commit()


def seed_demo_data():
    """Populate realistic restaurants, menus, and demo users if the database is empty."""
    with Session() as db:
        if db.query(m.User).count() > 0 or db.query(m.Restaurant).count() > 0:
            backfill_sample_images(db)
            return

        customer = m.User(
            name="Ahsan Raza",
            email="customer@khanakart.pk",
            password=hash_pw("demo123"),
            role="customer",
            phone="+92 300 4128901",
            default_address="House 14-B, Block K, Gulberg II, Lahore",
        )
        rider = m.User(
            name="Bilal Tariq",
            email="rider@khanakart.pk",
            password=hash_pw("demo123"),
            role="rider",
            phone="+92 321 8893412",
        )
        owner1 = m.User(
            name="Chef Kamran",
            email="owner@khanakart.pk",
            password=hash_pw("demo123"),
            role="owner",
            phone="+92 333 5510291",
        )
        owner2 = m.User(
            name="Zainab Malik",
            email="saffron@khanakart.pk",
            password=hash_pw("demo123"),
            role="owner",
        )
        owner3 = m.User(
            name="Omar Farooq",
            email="verde@khanakart.pk",
            password=hash_pw("demo123"),
            role="owner",
        )
        owner4 = m.User(
            name="Hina Chen",
            email="seoul@khanakart.pk",
            password=hash_pw("demo123"),
            role="owner",
        )
        db.add_all([customer, rider, owner1, owner2, owner3, owner4])
        db.flush()

        catalog = [
            (
                m.Restaurant(
                    owner_id=owner1.id,
                    name="Karachi Charcoal & Karahi",
                    cuisine="Pakistani & BBQ",
                    description="Smoky live-charcoal tikkas, handi karahis, and freshly baked tandoori naans.",
                    address="MM Alam Road, Gulberg III, Lahore",
                    delivery_time="25-35 min",
                    delivery_fee=120,
                    min_order=400,
                    is_open=True,
                    rating=4.9,
                    review_count=148,
                    promo_tag="Top Rated",
                    theme_color="#14532d",
                ),
                [
                    ("Smoked Chicken Malai Boti", "Creamy charcoal-grilled boneless cubes with mint chutney", "Starters", 790, 22, False, True),
                    ("Special Mutton Peshawari Karahi", "Slow-cooked tender mutton in fresh tomato & ginger wok", "Mains", 2450, 14, False, True),
                    ("Chicken Makhani Handi", "Silky spiced tomato butter gravy served piping hot", "Mains", 1590, 18, False, False),
                    ("Roghni Garlic Naan", "Brushed with sesame butter and roasted garlic", "Sides", 120, 60, True, False),
                    ("Mint Margarita", "Fresh crushed mint, lemon zest, and chilled fizz", "Drinks", 280, 40, True, True),
                ],
            ),
            (
                m.Restaurant(
                    owner_id=owner2.id,
                    name="Saffron & Clay",
                    cuisine="Biryani & Mughlai",
                    description="Aged basmati dum biryanis sealed in clay pots with aromatic whole spices.",
                    address="Johar Town Block H-2, Lahore",
                    delivery_time="20-30 min",
                    delivery_fee=99,
                    min_order=350,
                    is_open=True,
                    rating=4.8,
                    review_count=214,
                    promo_tag="Use KHANA10",
                    theme_color="#7c2d12",
                ),
                [
                    ("Royal Sindhi Chicken Biryani", "Fragrant saffron basmati layered with spiced chicken & potato", "Mains", 650, 35, False, True),
                    ("Mutton Dum Pukht Biryani", "Slow-steamed clay pot biryani with caramelized onions", "Mains", 1150, 20, False, True),
                    ("Paneer & Vegetable Pulao", "Aromatic basmati rice tossed with grilled cottage cheese", "Mains", 540, 25, True, False),
                    ("Burani Raita & Kachumber", "Whipped yogurt with roasted cumin and crisp salad", "Sides", 140, 50, True, False),
                    ("Shahi Tukray", "Cardamom saffron bread pudding topped with pistachios", "Desserts", 390, 18, True, True),
                ],
            ),
            (
                m.Restaurant(
                    owner_id=owner3.id,
                    name="Verde Artisanal Kitchen",
                    cuisine="Burgers & Bowls",
                    description="Smashed brioche burgers, crispy loaded fries, and fresh harvest protein bowls.",
                    address="DHA Phase 5, Raya Fairways, Lahore",
                    delivery_time="30-40 min",
                    delivery_fee=150,
                    min_order=500,
                    is_open=True,
                    rating=4.7,
                    review_count=96,
                    promo_tag="Free Delivery w/ FREEDEL",
                    theme_color="#065f46",
                ),
                [
                    ("Double Oklahoma Smash Burger", "Twin aged beef patties, cheddar melt, caramelized onions, house sauce", "Mains", 980, 24, False, True),
                    ("Nashville Crispy Chicken Brioche", "Buttermilk fried fillet, spicy glaze, pickled slaw", "Mains", 840, 28, False, True),
                    ("Avocado Harvest Quinoa Bowl", "Charred corn, roasted chickpeas, feta, lemon herb dressing", "Mains", 890, 15, True, False),
                    ("Truffle Parmesan Fries", "Crispy skin-on fries tossed in herb oil & aged cheese", "Sides", 420, 40, True, True),
                    ("Belgian Dark Chocolate Shake", "Thick hand-spun cocoa gelato shake", "Drinks", 490, 22, True, False),
                ],
            ),
            (
                m.Restaurant(
                    owner_id=owner4.id,
                    name="Seoul Street Wok",
                    cuisine="Asian Fusion",
                    description="High-flame wok noodles, crispy Korean fried chicken, and steamed bao buns.",
                    address="Bahria Town Sector C, Lahore",
                    delivery_time="30-45 min",
                    delivery_fee=140,
                    min_order=450,
                    is_open=True,
                    rating=4.8,
                    review_count=112,
                    promo_tag="Rs 200 off Rs 1k+",
                    theme_color="#1e3a8a",
                ),
                [
                    ("Gochujang Glazed Wings (6 pcs)", "Double-fried crispy wings in sweet-heat Korean glaze", "Starters", 760, 25, False, True),
                    ("Wok-Charred Beef Chow Mein", "Hand-pulled noodles, tenderloin strips, bok choy & sesame", "Mains", 1120, 18, False, True),
                    ("Crispy Tofu Kung Pao", "Wok-tossed tofu with roasted peanuts and chili garlic sauce", "Mains", 820, 20, True, False),
                    ("Steamed Chicken Bao (2 pcs)", "Fluffy milk buns with hoisin glazed chicken & pickled cucumber", "Starters", 640, 26, False, False),
                    ("Peach Iced Oolong Tea", "Brewed Taiwanese oolong over ice with white peach", "Drinks", 340, 35, True, False),
                ],
            ),
        ]

        for restaurant, dishes in catalog:
            restaurant.image_url = RESTAURANT_IMAGES.get(restaurant.name)
            db.add(restaurant)
            db.flush()
            for name, desc, cat, price, stock, is_veg, is_popular in dishes:
                db.add(
                    m.MenuItem(
                        restaurant_id=restaurant.id,
                        name=name,
                        description=desc,
                        category=cat,
                        price=price,
                        stock=stock,
                        is_veg=is_veg,
                        is_popular=is_popular,
                        is_available=True,
                        image_url=DISH_IMAGES.get(name),
                    )
                )

        db.commit()
