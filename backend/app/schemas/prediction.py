from pydantic import BaseModel
from typing import Optional


class PredictionResponse(BaseModel):
    disease: str
    crop_type: Optional[str] = None
    predicted_crop: Optional[str] = None
    crop_match: Optional[bool] = None
    symptoms: Optional[str] = None
    confidence: float
    severity: str
    recommendation: str
    treatment: str
    prevention: str
    treatment_hindi: str
    prevention_hindi: str
    gradcam_url: Optional[str] = None
    environment: Optional[dict] = None

    # Actual uploaded leaf 3D reconstruction
    leaf_model_url: Optional[str] = None
    leaf_model_status: Optional[str] = None
    leaf_model_dimensions: Optional[dict] = None

    # Grad-CAM candidate regions, not confirmed infection masks
    infection_analysis: Optional[dict] = None

