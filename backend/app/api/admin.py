
from datetime import timezone

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import func
from sqlalchemy.orm import Session

from backend.app.db.database import get_db
from backend.app.db.models import User, Prediction
from backend.app.api.auth import get_current_admin


router = APIRouter(
    prefix="/api/admin",
    tags=["Admin"]
)


# --------------------------------------------------
# HELPER FUNCTIONS
# --------------------------------------------------

def utc_iso(value):
    """Convert database datetime into an ISO formatted string."""

    if not value:
        return None

    if value.tzinfo is None:
        value = value.replace(tzinfo=timezone.utc)

    return value.isoformat()


def count_admins(db: Session):
    """Return the current number of administrator accounts."""

    return (
        db.query(User)
        .filter(User.role == "admin")
        .count()
    )


def get_user_by_id(db: Session, user_id: int):
    """Find a user using their database ID."""

    return (
        db.query(User)
        .filter(User.id == user_id)
        .first()
    )


# --------------------------------------------------
# ADMIN STATISTICS
# --------------------------------------------------

@router.get("/stats")
def get_admin_stats(
    db: Session = Depends(get_db),
    admin: User = Depends(get_current_admin)
):
    total_users = db.query(User).count()

    total_admins = count_admins(db)

    total_normal_users = (
        db.query(User)
        .filter(User.role == "user")
        .count()
    )

    total_predictions = db.query(Prediction).count()

    # Count different disease names recorded in predictions.
    disease_classes = (
        db.query(func.count(func.distinct(Prediction.disease)))
        .filter(Prediction.disease.isnot(None))
        .scalar()
    ) or 0

    return {
        "total_users": total_users,
        "total_admins": total_admins,
        "normal_users": total_normal_users,
        "predictions": total_predictions,
        "disease_classes": disease_classes,
        "system_status": "Online",

        # Model evaluation metrics reported for the trained model.
        # These are evaluation results, not live database statistics.
        "test_accuracy": 99.3248,
        "macro_f1": 98.9173
    }


# --------------------------------------------------
# USER MANAGEMENT
# --------------------------------------------------

@router.get("/users")
def get_users(
    db: Session = Depends(get_db),
    admin: User = Depends(get_current_admin)
):
    users = (
        db.query(User)
        .order_by(User.id.desc())
        .all()
    )

    return [
        {
            "id": user.id,
            "name": user.name,
            "email": user.email,
            "role": user.role,
            "created_at": utc_iso(user.created_at)
        }
        for user in users
    ]


# --------------------------------------------------
# CHANGE USER ROLE
# --------------------------------------------------

@router.patch("/users/{user_id}/role")
def change_user_role(
    user_id: int,
    role: str,
    db: Session = Depends(get_db),
    admin: User = Depends(get_current_admin)
):
    role = role.strip().lower()

    if role not in ["user", "admin"]:
        raise HTTPException(
            status_code=400,
            detail="Role must be user or admin."
        )

    user = get_user_by_id(db, user_id)

    if not user:
        raise HTTPException(
            status_code=404,
            detail="User not found."
        )

    # An administrator cannot remove their own admin access.
    if user.id == admin.id and role != "admin":
        raise HTTPException(
            status_code=400,
            detail="You cannot remove your own administrator role."
        )

    # Prevent removal of the final administrator.
    if user.role == "admin" and role == "user":
        if count_admins(db) <= 1:
            raise HTTPException(
                status_code=400,
                detail="Cannot demote the last administrator."
            )

    user.role = role

    try:
        db.commit()
        db.refresh(user)
    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Unable to update the user role."
        )

    return {
        "message": "User role updated successfully.",
        "user": {
            "id": user.id,
            "name": user.name,
            "email": user.email,
            "role": user.role
        }
    }


# --------------------------------------------------
# DELETE USER
# --------------------------------------------------

@router.delete("/users/{user_id}")
def delete_user(
    user_id: int,
    db: Session = Depends(get_db),
    admin: User = Depends(get_current_admin)
):
    user = get_user_by_id(db, user_id)

    if not user:
        raise HTTPException(
            status_code=404,
            detail="User not found."
        )

    # Prevent an administrator from deleting their own account.
    if user.id == admin.id:
        raise HTTPException(
            status_code=400,
            detail="You cannot delete your own admin account."
        )

    # Prevent deletion of the last administrator.
    if user.role == "admin" and count_admins(db) <= 1:
        raise HTTPException(
            status_code=400,
            detail="Cannot delete the last administrator."
        )

    # Preserve prediction history instead of deleting it automatically.
    prediction_count = (
        db.query(Prediction)
        .filter(Prediction.user_id == user.id)
        .count()
    )

    if prediction_count > 0:
        raise HTTPException(
            status_code=409,
            detail=(
                "This user has prediction history. "
                "Delete or archive the prediction records first."
            )
        )

    try:
        db.delete(user)
        db.commit()
    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Unable to delete this user."
        )

    return {
        "message": "User deleted successfully."
    }


# --------------------------------------------------
# ALL PREDICTIONS
# --------------------------------------------------

@router.get("/predictions")
def get_admin_predictions(
    db: Session = Depends(get_db),
    admin: User = Depends(get_current_admin)
):
    predictions = (
        db.query(Prediction, User)
        .join(
            User,
            Prediction.user_id == User.id
        )
        .order_by(Prediction.created_at.desc())
        .all()
    )

    return [
        {
            "id": prediction.id,
            "user_id": prediction.user_id,
            "user_name": user.name,
            "user_email": user.email,

            "disease": prediction.disease,
            "confidence": prediction.confidence,
            "severity": prediction.severity,
            "recommendation": prediction.recommendation,

            "image_name": prediction.image_name,
            "gradcam_url": prediction.gradcam_url,

            "environment_mode": prediction.environment_mode,
            "temperature": prediction.temperature,
            "humidity": prediction.humidity,
            "rainfall": prediction.rainfall,
            "wind_speed": prediction.wind_speed,
            "soil_ph": prediction.soil_ph,
            "soil_moisture": prediction.soil_moisture,
            "nitrogen": prediction.nitrogen,

            "created_at": utc_iso(prediction.created_at)
        }
        for prediction, user in predictions
    ]


# --------------------------------------------------
# DISEASE ANALYTICS
# --------------------------------------------------

@router.get("/disease-analytics")
def get_disease_analytics(
    db: Session = Depends(get_db),
    admin: User = Depends(get_current_admin)
):
    results = (
        db.query(
            Prediction.disease,
            func.count(Prediction.id).label("count")
        )
        .filter(Prediction.disease.isnot(None))
        .group_by(Prediction.disease)
        .order_by(func.count(Prediction.id).desc())
        .all()
    )

    return [
        {
            "disease": disease,
            "count": count
        }
        for disease, count in results
    ]
