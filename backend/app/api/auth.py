
import random
from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends, HTTPException
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.orm import Session

from backend.app.db.database import get_db
from backend.app.db.models import User
from backend.app.schemas.auth import (
    RegisterRequest,
    LoginRequest,
    PhoneOTPRequest,
    VerifyOTPRequest,
    ResetPasswordRequest,
    TokenResponse,
    UserResponse
)
from backend.app.core.security import (
    hash_password,
    verify_password,
    create_access_token,
    decode_access_token
)


router = APIRouter(
    prefix="/api/auth",
    tags=["Authentication"]
)

security = HTTPBearer()


def normalize_phone(phone: str) -> str:
    return phone.strip().replace(" ", "").replace("-", "")


def generate_otp() -> str:
    return str(random.randint(100000, 999999))


def save_otp(user: User, db: Session) -> str:
    otp = generate_otp()

    user.otp_code = otp
    user.otp_expires_at = datetime.now(timezone.utc) + timedelta(minutes=5)

    db.commit()
    db.refresh(user)

    return otp


def verify_otp(user: User, otp: str) -> bool:
    if not user.otp_code or not user.otp_expires_at:
        return False

    expiry = user.otp_expires_at

    if expiry.tzinfo is None:
        expiry = expiry.replace(tzinfo=timezone.utc)

    if datetime.now(timezone.utc) > expiry:
        return False

    return user.otp_code == otp


@router.post("/register", response_model=UserResponse)
def register(
    request: RegisterRequest,
    db: Session = Depends(get_db)
):
    # Phone is optional during registration.
    phone = normalize_phone(request.phone) if request.phone else None

    existing_email = (
        db.query(User)
        .filter(User.email == request.email)
        .first()
    )

    if existing_email:
        raise HTTPException(
            status_code=400,
            detail="Email is already registered."
        )

    # Check duplicate phone numbers only when one was provided.
    if phone:
        existing_phone = (
            db.query(User)
            .filter(User.phone == phone)
            .first()
        )

        if existing_phone:
            raise HTTPException(
                status_code=400,
                detail="Phone number is already registered."
            )

    user = User(
        name=request.name,
        email=request.email,
        phone=phone,
        password=hash_password(request.password),
        role="user",
        otp_verified=0
    )

    db.add(user)
    db.commit()
    db.refresh(user)

    return user


@router.post("/login", response_model=TokenResponse)
def login(
    request: LoginRequest,
    db: Session = Depends(get_db)
):
    user = (
        db.query(User)
        .filter(User.email == request.email)
        .first()
    )

    if not user or not verify_password(
        request.password,
        user.password
    ):
        raise HTTPException(
            status_code=401,
            detail="Invalid email or password."
        )

    access_token = create_access_token(
        {
            "sub": str(user.id),
            "role": user.role
        }
    )

    return TokenResponse(
        access_token=access_token,
        token_type="bearer",
        user=user
    )


@router.post("/phone/send-otp")
def send_phone_login_otp(
    request: PhoneOTPRequest,
    db: Session = Depends(get_db)
):
    phone = normalize_phone(request.phone)

    user = (
        db.query(User)
        .filter(User.phone == phone)
        .first()
    )

    if not user:
        raise HTTPException(
            status_code=404,
            detail="Phone number is not registered."
        )

    otp = save_otp(user, db)

    return {
        "message": "OTP generated successfully.",
        "phone": phone,
        "dev_otp": otp
    }


@router.post("/phone/verify-otp", response_model=TokenResponse)
def verify_phone_login_otp(
    request: VerifyOTPRequest,
    db: Session = Depends(get_db)
):
    phone = normalize_phone(request.phone)

    user = (
        db.query(User)
        .filter(User.phone == phone)
        .first()
    )

    if not user:
        raise HTTPException(
            status_code=404,
            detail="Phone number is not registered."
        )

    if not verify_otp(user, request.otp):
        raise HTTPException(
            status_code=401,
            detail="Invalid or expired OTP."
        )

    user.otp_verified = 1
    user.otp_code = None
    user.otp_expires_at = None

    db.commit()
    db.refresh(user)

    access_token = create_access_token(
        {
            "sub": str(user.id),
            "role": user.role
        }
    )

    return TokenResponse(
        access_token=access_token,
        token_type="bearer",
        user=user
    )


@router.post("/forgot-password/send-otp")
def forgot_password_send_otp(
    request: PhoneOTPRequest,
    db: Session = Depends(get_db)
):
    phone = normalize_phone(request.phone)

    user = (
        db.query(User)
        .filter(User.phone == phone)
        .first()
    )

    if not user:
        raise HTTPException(
            status_code=404,
            detail="Phone number is not registered."
        )

    otp = save_otp(user, db)

    return {
        "message": "Password reset OTP generated successfully.",
        "phone": phone,
        "dev_otp": otp
    }


@router.post("/forgot-password/reset")
def reset_password(
    request: ResetPasswordRequest,
    db: Session = Depends(get_db)
):
    phone = normalize_phone(request.phone)

    user = (
        db.query(User)
        .filter(User.phone == phone)
        .first()
    )

    if not user:
        raise HTTPException(
            status_code=404,
            detail="Phone number is not registered."
        )

    if not verify_otp(user, request.otp):
        raise HTTPException(
            status_code=401,
            detail="Invalid or expired OTP."
        )

    user.password = hash_password(request.new_password)
    user.otp_code = None
    user.otp_expires_at = None
    user.otp_verified = 1

    db.commit()

    return {
        "message": "Password reset successfully."
    }


def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(security),
    db: Session = Depends(get_db)
):
    token = credentials.credentials
    payload = decode_access_token(token)

    if not payload:
        raise HTTPException(
            status_code=401,
            detail="Invalid or expired token."
        )

    user_id = payload.get("sub")

    if not user_id:
        raise HTTPException(
            status_code=401,
            detail="Invalid authentication token."
        )

    user = (
        db.query(User)
        .filter(User.id == int(user_id))
        .first()
    )

    if not user:
        raise HTTPException(
            status_code=401,
            detail="User not found."
        )

    return user


def get_current_admin(
    current_user: User = Depends(get_current_user)
):
    if current_user.role != "admin":
        raise HTTPException(
            status_code=403,
            detail="Admin access required."
        )

    return current_user


@router.get("/me", response_model=UserResponse)
def get_me(
    current_user: User = Depends(get_current_user)
):
    return current_user


@router.get("/admin-test")
def admin_test(
    current_admin: User = Depends(get_current_admin)
):
    return {
        "message": "Admin access verified successfully.",
        "admin_id": current_admin.id,
        "admin_name": current_admin.name,
        "role": current_admin.role
    }
