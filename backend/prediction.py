import os
import pickle
import warnings
from dataclasses import dataclass

import joblib
import numpy as np

from backend.config import BACKEND_DIR, PROJECT_ROOT
from backend.schemas import HeartPredictionInput

warnings.filterwarnings("ignore", category=UserWarning)

# Stage-1 heart.csv normalization constants matching the Kaggle training notebook
# before StandardScaler (scaler.pkl) and KNeighborsClassifier (KNN_heart.pkl).
STAGE1_MEANS = {
    "Age": 53.510893246187365,
    "RestingBP": 132.54089324618738,
    "Cholesterol": 244.63625272331154,
    "MaxHR": 136.80936819172112,
    "Oldpeak": 0.8873638344226579,
}
STAGE1_SCALES = {
    "Age": 9.427477516153495,
    "RestingBP": 17.980130538770236,
    "Cholesterol": 53.28898103438841,
    "MaxHR": 25.44646307530939,
    "Oldpeak": 1.065989072198759,
}

CHEST_PAIN_MAP = {"ASY": (0, 0, 0), "ATA": (1, 0, 0), "NAP": (0, 1, 0), "TA": (0, 0, 1)}
ECG_MAP = {"LVH": (0, 0), "Normal": (1, 0), "ST": (0, 1)}
SLOPE_MAP = {"Down": (0, 0), "Flat": (1, 0), "Up": (0, 1)}


def _resolve_artifact(filename: str) -> str:
    """Locate existing pickle files cleanly in backend/ml_models or workspace root."""
    candidates = [
        os.path.join(BACKEND_DIR, "ml_models", filename),
        os.path.join(PROJECT_ROOT, filename),
    ]
    for path in candidates:
        if os.path.isfile(path):
            return path
    raise FileNotFoundError(f"Required ML artifact missing: {filename} (checked {candidates})")


@dataclass
class MLBundle:
    model: object
    scaler: object
    feature_columns: list[str]
    artifact_paths: dict[str, str]


def load_ml_bundle() -> MLBundle:
    """Load existing KNN model, StandardScaler, and feature column order without retraining."""
    model_path = _resolve_artifact("KNN_heart.pkl")
    scaler_path = _resolve_artifact("scaler.pkl")
    columns_path = _resolve_artifact("columns.pkl")

    model = joblib.load(model_path)
    scaler = joblib.load(scaler_path)
    with open(columns_path, "rb") as fp:
        columns = list(pickle.load(fp))

    expected_in_scaler = list(getattr(scaler, "feature_names_in_", columns))
    if expected_in_scaler != columns:
        raise RuntimeError(
            f"Incompatible ML artifacts: scaler features {expected_in_scaler} do not match columns.pkl {columns}."
        )

    return MLBundle(
        model=model,
        scaler=scaler,
        feature_columns=columns,
        artifact_paths={"model": model_path, "scaler": scaler_path, "columns": columns_path},
    )


def preprocess_features(payload: HeartPredictionInput, feature_columns: list[str]) -> tuple[np.ndarray, dict[str, int]]:
    """Apply Stage-1 encoding and preserve the exact column order from columns.pkl."""
    eff_chol = STAGE1_MEANS["Cholesterol"] if payload.cholesterol == 0 else payload.cholesterol
    eff_bp = STAGE1_MEANS["RestingBP"] if payload.resting_bp == 0 else payload.resting_bp

    cp_ata, cp_nap, cp_ta = CHEST_PAIN_MAP[payload.chest_pain_type]
    ecg_normal, ecg_st = ECG_MAP[payload.resting_ecg]
    slope_flat, slope_up = SLOPE_MAP[payload.st_slope]

    raw_encoded = {
        "Age": int((payload.age - STAGE1_MEANS["Age"]) / STAGE1_SCALES["Age"]),
        "RestingBP": int((eff_bp - STAGE1_MEANS["RestingBP"]) / STAGE1_SCALES["RestingBP"]),
        "Cholesterol": int((eff_chol - STAGE1_MEANS["Cholesterol"]) / STAGE1_SCALES["Cholesterol"]),
        "FastingBS": int(payload.fasting_bs),
        "MaxHR": int((payload.max_hr - STAGE1_MEANS["MaxHR"]) / STAGE1_SCALES["MaxHR"]),
        "Oldpeak": int((payload.oldpeak - STAGE1_MEANS["Oldpeak"]) / STAGE1_SCALES["Oldpeak"]),
        "Sex_M": 1 if payload.sex == "M" else 0,
        "ChestPainType_ATA": cp_ata,
        "ChestPainType_NAP": cp_nap,
        "ChestPainType_TA": cp_ta,
        "RestingECG_Normal": ecg_normal,
        "RestingECG_ST": ecg_st,
        "ExerciseAngina_Y": 1 if payload.exercise_angina == "Y" else 0,
        "ST_Slope_Flat": slope_flat,
        "ST_Slope_Up": slope_up,
    }
    ordered = {col: raw_encoded[col] for col in feature_columns}
    row = np.array([[ordered[col] for col in feature_columns]], dtype=float)
    return row, ordered


def predict_with_bundle(bundle: MLBundle, payload: HeartPredictionInput) -> dict:
    """Scale features with scaler.pkl and run KNN_heart.pkl prediction."""
    input_df, encoded = preprocess_features(payload, bundle.feature_columns)
    scaled = bundle.scaler.transform(input_df)
    pred = int(bundle.model.predict(scaled)[0])

    # KNeighborsClassifier exposes uniform vote ratios over K nearest training neighbors.
    # Report this honestly only as neighbor vote fraction, never as clinical certainty.
    neighbor_ratio = None
    if hasattr(bundle.model, "predict_proba"):
        probs = bundle.model.predict_proba(scaled)[0]
        if len(probs) > 1:
            neighbor_ratio = round(float(probs[1]), 4)

    risk_category = "Elevated Risk Indicator" if pred == 1 else "Lower Risk Indicator"

    return {
        "prediction_result": pred,
        "risk_category": risk_category,
        "neighbor_ratio": neighbor_ratio,
        "encoded_features": encoded,
        "model_info": {
            "algorithm": type(bundle.model).__name__,
            "n_neighbors": int(getattr(bundle.model, "n_neighbors", 5)),
            "features_count": len(bundle.feature_columns),
        },
    }
