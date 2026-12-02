from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from backend.app.api.prediction import router as prediction_router
from backend.app.api.auth import router as auth_router
from backend.app.api.admin import router as admin_router
from backend.app.db.database import Base, engine
from backend.app.db.models import User

Base.metadata.create_all(bind=engine)


# Add new optional prediction fields to existing SQLite databases.
# Existing prediction records are preserved.
def migrate_prediction_columns():
    with engine.begin() as connection:
        columns = {
            row[1]
            for row in connection.exec_driver_sql(
                "PRAGMA table_info(predictions)"
            ).fetchall()
        }

        if "crop_type" not in columns:
            connection.exec_driver_sql(
                "ALTER TABLE predictions ADD COLUMN crop_type VARCHAR(80)"
            )

        if "symptoms" not in columns:
            connection.exec_driver_sql(
                "ALTER TABLE predictions ADD COLUMN symptoms TEXT"
            )


migrate_prediction_columns()

app = FastAPI(
    title="AgroFusionAI",
    description="Crop Disease Prediction Using Multimodal Data",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(prediction_router)
app.include_router(auth_router)
app.include_router(admin_router)


@app.get("/")
def root():
    return {
        "project": "AgroFusionAI",
        "status": "running",
        "message": "Crop Disease Prediction Using Multimodal Data API"
    }


@app.get("/health")
def health():
    return {"status": "healthy"}
