from datetime import datetime
from typing import Any, Literal
from pydantic import BaseModel, Field


class RegisterRequest(BaseModel):
    full_name: str = Field(..., min_length=2, max_length=120)
    email: str = Field(..., min_length=5, max_length=180, pattern=r"^[^@\s]+@[^@\s]+\.[^@\s]+$")
    password: str = Field(..., min_length=6, max_length=128)


class LoginRequest(BaseModel):
    email: str = Field(..., min_length=5, max_length=180, pattern=r"^[^@\s]+@[^@\s]+\.[^@\s]+$")
    password: str = Field(..., min_length=1, max_length=128)


class UserProfileResponse(BaseModel):
    user_id: int
    full_name: str
    email: str
    profile_picture: str | None = None
    google_id: str | None = None
    age: int | None = None
    phone: str | None = None
    height_cm: float | None = None
    weight_kg: float | None = None
    health_notes: str | None = None
    created_at: datetime


class ProfileUpdateRequest(BaseModel):
    full_name: str = Field(..., min_length=2, max_length=120)
    age: int | None = Field(default=None, ge=1, le=120)
    phone: str | None = Field(default=None, max_length=32)
    height_cm: float | None = Field(default=None, ge=50, le=260)
    weight_kg: float | None = Field(default=None, ge=15, le=350)
    health_notes: str | None = Field(default=None, max_length=1000)


class HeartPredictionInput(BaseModel):
    """Exact clinical inputs mapped to the 15-feature columns.pkl schema."""

    age: int = Field(..., ge=18, le=120)
    sex: Literal["M", "F"]
    chest_pain_type: Literal["ASY", "ATA", "NAP", "TA"]
    resting_bp: float = Field(..., ge=40, le=300)
    cholesterol: float = Field(..., ge=0, le=800)
    fasting_bs: Literal[0, 1]
    resting_ecg: Literal["Normal", "ST", "LVH"]
    max_hr: int = Field(..., ge=40, le=250)
    exercise_angina: Literal["Y", "N"]
    oldpeak: float = Field(..., ge=-5.0, le=10.0)
    st_slope: Literal["Up", "Flat", "Down"]


class PredictionRecordResponse(BaseModel):
    prediction_id: int
    user_id: int
    input_features: dict[str, Any]
    prediction_result: int
    risk_category: str
    neighbor_ratio: float | None = None
    encoded_features: dict[str, int] | None = None
    model_info: dict[str, str | int] | None = None
    disclaimer: str
    created_at: datetime
