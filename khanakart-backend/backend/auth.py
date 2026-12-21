import os
import time
import jwt
import bcrypt
from fastapi import APIRouter, Depends, HTTPException
from fastapi.security import HTTPBearer
from database import get_db
import models
import schemas

router = APIRouter(prefix="/auth", tags=["auth"])
KEY = os.getenv("SECRET_KEY") or "khanakart-dev-fallback-secret-key-2026"
bearer = HTTPBearer()


def user_payload(u: models.User):
    return {
        "id": u.id,
        "name": u.name,
        "email": u.email,
        "role": u.role,
        "phone": u.phone,
        "default_address": u.default_address,
    }


def token_for(u: models.User):
    t = jwt.encode(
        {"sub": str(u.id), "role": u.role, "exp": int(time.time()) + 86400},
        KEY,
        algorithm="HS256",
    )
    return {"token": t, **user_payload(u)}


def current_user(cred=Depends(bearer), db=Depends(get_db)):
    try:
        uid = int(jwt.decode(cred.credentials, KEY, algorithms=["HS256"])["sub"])
    except (jwt.PyJWTError, ValueError, KeyError):
        raise HTTPException(401, "Session expired. Please log in again.")
    user = db.get(models.User, uid)
    if not user:
        raise HTTPException(401, "Account not found. Please log in again.")
    return user


def role(name: str):
    def check(user: models.User = Depends(current_user)):
        if user.role != name:
            raise HTTPException(403, f"Access restricted to {name} accounts")
        return user

    return check


@router.post("/register", status_code=201)
def register(d: schemas.Register, db=Depends(get_db)):
    email = d.email.lower().strip()
    if db.query(models.User).filter_by(email=email).first():
        raise HTTPException(409, "An account with this email already exists")
    hashed = bcrypt.hashpw(d.password.encode(), bcrypt.gensalt()).decode()
    u = models.User(
        name=d.name.strip(),
        email=email,
        password=hashed,
        role=d.role,
        phone=d.phone.strip() if d.phone else None,
    )
    db.add(u)
    db.commit()
    db.refresh(u)
    return token_for(u)


@router.post("/login")
def login(d: schemas.Login, db=Depends(get_db)):
    email = d.email.lower().strip()
    u = db.query(models.User).filter_by(email=email).first()
    if not u or not bcrypt.checkpw(d.password.encode(), u.password.encode()):
        raise HTTPException(401, "Invalid email or password")
    return token_for(u)


@router.get("/me")
def me(user: models.User = Depends(current_user)):
    return user_payload(user)


@router.patch("/profile")
def update_profile(d: schemas.ProfileUpdate, user: models.User = Depends(current_user), db=Depends(get_db)):
    user.name = d.name.strip()
    user.phone = d.phone.strip() if d.phone else None
    user.default_address = d.default_address.strip() if d.default_address else None
    db.commit()
    db.refresh(user)
    return user_payload(user)
