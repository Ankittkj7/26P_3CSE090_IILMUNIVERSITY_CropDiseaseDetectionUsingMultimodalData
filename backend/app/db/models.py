from datetime import datetime

from sqlalchemy import Column, DateTime, Float, ForeignKey, Integer, String, Text

from backend.app.db.database import Base


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), nullable=False)
    email = Column(String(150), unique=True, index=True, nullable=False)
    phone = Column(String(20), unique=True, index=True, nullable=True)
    password = Column(String(255), nullable=False)
    role = Column(String(20), default="user", nullable=False)

    otp_code = Column(String(10), nullable=True)
    otp_expires_at = Column(DateTime, nullable=True)
    otp_verified = Column(Integer, default=0, nullable=False)

    created_at = Column(DateTime, default=datetime.utcnow)


class Prediction(Base):
    __tablename__ = "predictions"

    id = Column(Integer, primary_key=True, index=True)

    user_id = Column(
        Integer,
        ForeignKey("users.id"),
        nullable=False,
        index=True
    )

    disease = Column(String(255), nullable=False)
    crop_type = Column(String(80), nullable=True)
    symptoms = Column(Text, nullable=True)
    confidence = Column(Float, nullable=False)
    severity = Column(String(50), nullable=False)
    recommendation = Column(Text, nullable=False)
    image_name = Column(String(255), nullable=True)
    gradcam_url = Column(String(500), nullable=True)

    environment_mode = Column(
        String(20),
        default="automatic",
        nullable=False
    )

    temperature = Column(Float, nullable=True)
    humidity = Column(Float, nullable=True)
    rainfall = Column(Float, nullable=True)
    wind_speed = Column(Float, nullable=True)
    soil_ph = Column(Float, nullable=True)
    soil_moisture = Column(Float, nullable=True)
    nitrogen = Column(Float, nullable=True)

    created_at = Column(
        DateTime,
        default=datetime.utcnow,
        index=True
    )