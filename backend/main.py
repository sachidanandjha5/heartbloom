import json
import logging
import os
from contextlib import asynccontextmanager

from fastapi import APIRouter, Depends, FastAPI, HTTPException, Request, Response, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, JSONResponse
from fastapi.staticfiles import StaticFiles
from sqlalchemy import text
from sqlalchemy.orm import Session

from backend.auth import (
    authenticate_user,
    clear_session_cookie,
    create_access_token,
    get_current_user,
    register_user,
    resolve_user_from_request,
    set_session_cookie,
)
from backend import database
from backend.config import PROJECT_ROOT, settings
from backend.database import Base, get_db
from backend.models import Prediction, User
from backend.prediction import load_ml_bundle, predict_with_bundle
from backend.schemas import (
    HeartPredictionInput,
    LoginRequest,
    PredictionRecordResponse,
    ProfileUpdateRequest,
    RegisterRequest,
    UserProfileResponse,
)

logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(name)s: %(message)s")
logger = logging.getLogger("heartbloom.api")

DISCLAIMER_TEXT = (
    "This application provides predictions based on a machine learning model trained on a dataset. "
    "It is not a medical diagnostic tool and cannot confirm or rule out heart disease. "
    "Always consult a qualified healthcare professional for medical advice."
)


def _serialize_user(user: User) -> UserProfileResponse:
    return UserProfileResponse(
        user_id=user.user_id,
        full_name=user.full_name,
        email=user.email,
        profile_picture=user.profile_picture,
        google_id=user.google_id,
        age=user.age,
        phone=user.phone,
        height_cm=user.height_cm,
        weight_kg=user.weight_kg,
        health_notes=user.health_notes,
        created_at=user.created_at,
    )


def _serialize_prediction(row: Prediction, encoded: dict | None = None, model_info: dict | None = None) -> PredictionRecordResponse:
    clean_category = row.risk_category.replace(" (Class 1)", "").replace(" (Class 0)", "")
    return PredictionRecordResponse(
        prediction_id=row.prediction_id,
        user_id=row.user_id,
        input_features=json.loads(row.input_features),
        prediction_result=row.prediction_result,
        risk_category=clean_category,
        neighbor_ratio=row.neighbor_ratio,
        encoded_features=encoded,
        model_info=model_info,
        disclaimer=DISCLAIMER_TEXT,
        created_at=row.created_at,
    )


@asynccontextmanager
async def lifespan(app: FastAPI):
    Base.metadata.create_all(bind=database.engine)
    database.ensure_schema(database.engine)
    app.state.ml_bundle = load_ml_bundle()
    logger.info("Loaded ML bundle from: %s", app.state.ml_bundle.artifact_paths)
    yield


app = FastAPI(
    title="HeartBloom – Heart Disease Prediction & Personal Dashboard API",
    description="A Little Care for Your Heart. Your personal companion for understanding heart health through machine learning-based risk prediction.",
    version="1.0.0",
    lifespan=lifespan,
    docs_url=None if settings.IS_PRODUCTION else "/docs",
    redoc_url=None if settings.IS_PRODUCTION else "/redoc",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type"],
)


@app.middleware("http")
async def security_headers_middleware(request: Request, call_next):
    try:
        response = await call_next(request)
    except Exception:
        logger.exception("Unhandled error while processing %s %s", request.method, request.url.path)
        return JSONResponse(status_code=500, content={"detail": "Internal server error."})

    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
    content_type = response.headers.get("content-type", "")
    if request.url.path.startswith(("/api", "/auth", "/predict", "/predictions")) or (
        request.url.path == "/profile" and not content_type.startswith("text/html")
    ):
        response.headers["Cache-Control"] = "no-store, no-cache, must-revalidate, private"
        response.headers["Pragma"] = "no-cache"
    return response


api_router = APIRouter()


# ---------------------------------------------------------
# Health & Model Schema Introspection
# ---------------------------------------------------------
@api_router.get("/health")
def health_check(request: Request, db: Session = Depends(get_db)):
    bundle = getattr(request.app.state, "ml_bundle", None)
    if bundle is None:
        raise HTTPException(status_code=503, detail="ML artifacts are not loaded.")
    db.execute(text("SELECT 1"))
    return {
        "status": "ok",
        "app": "HeartBloom",
        "database": "ok",
        "model_type": type(bundle.model).__name__,
        "n_neighbors": int(getattr(bundle.model, "n_neighbors", 5)),
        "feature_columns": bundle.feature_columns,
    }


# ---------------------------------------------------------
# Email & Password Authentication
# ---------------------------------------------------------
@api_router.post("/auth/register", status_code=status.HTTP_201_CREATED)
def auth_register(payload: RegisterRequest, response: Response, db: Session = Depends(get_db)):
    """Create a user account with hashed password and set an HttpOnly session cookie."""
    user = register_user(db, full_name=payload.full_name, email=payload.email, password=payload.password)
    token = create_access_token(user)
    set_session_cookie(response, token)
    return {"user": _serialize_user(user)}


@api_router.post("/auth/login")
def auth_login(payload: LoginRequest, response: Response, db: Session = Depends(get_db)):
    """Verify email/password credentials and set an HttpOnly session cookie."""
    user = authenticate_user(db, email=payload.email, password=payload.password)
    token = create_access_token(user)
    set_session_cookie(response, token)
    return {"user": _serialize_user(user)}


@api_router.post("/auth/logout")
def auth_logout(response: Response):
    clear_session_cookie(response)
    return {"status": "logged_out"}


@api_router.get("/auth/me", response_model=dict[str, UserProfileResponse])
def auth_me(current_user: User = Depends(get_current_user)):
    return {"user": _serialize_user(current_user)}


# ---------------------------------------------------------
# Profile Endpoints
# ---------------------------------------------------------
@api_router.get("/profile", response_model=UserProfileResponse)
def get_profile(current_user: User = Depends(get_current_user)):
    return _serialize_user(current_user)


@api_router.put("/profile", response_model=UserProfileResponse)
def update_profile(
    payload: ProfileUpdateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    current_user.full_name = payload.full_name.strip()
    current_user.age = payload.age
    current_user.phone = payload.phone.strip() if payload.phone else None
    current_user.height_cm = payload.height_cm
    current_user.weight_kg = payload.weight_kg
    current_user.health_notes = payload.health_notes.strip() if payload.health_notes else None
    db.add(current_user)
    db.commit()
    db.refresh(current_user)
    return _serialize_user(current_user)


# ---------------------------------------------------------
# Heart Disease ML Prediction & Personal History Endpoints
# ---------------------------------------------------------
@api_router.post("/predict", response_model=PredictionRecordResponse, status_code=201)
def run_prediction(
    payload: HeartPredictionInput,
    request: Request,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Run prediction using the loaded KNN pickle model + scaler and persist to caller's history."""
    bundle = getattr(request.app.state, "ml_bundle", None)
    if bundle is None:
        raise HTTPException(status_code=503, detail="ML artifacts are not loaded.")

    result = predict_with_bundle(bundle, payload)
    record = Prediction(
        user_id=current_user.user_id,
        input_features=payload.model_dump_json(),
        prediction_result=result["prediction_result"],
        risk_category=result["risk_category"],
        neighbor_ratio=result["neighbor_ratio"],
    )
    db.add(record)
    db.commit()
    db.refresh(record)
    return _serialize_prediction(record, encoded=result["encoded_features"], model_info=result["model_info"])


@api_router.get("/predictions", response_model=list[PredictionRecordResponse])
def list_predictions(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    rows = (
        db.query(Prediction)
        .filter(Prediction.user_id == current_user.user_id)
        .order_by(Prediction.created_at.desc(), Prediction.prediction_id.desc())
        .all()
    )
    return [_serialize_prediction(r) for r in rows]


@api_router.get("/predictions/{prediction_id}", response_model=PredictionRecordResponse)
def get_prediction(
    prediction_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    row = (
        db.query(Prediction)
        .filter(Prediction.prediction_id == prediction_id, Prediction.user_id == current_user.user_id)
        .first()
    )
    if not row:
        raise HTTPException(status_code=404, detail="Prediction record not found.")
    return _serialize_prediction(row)


@api_router.delete("/predictions/{prediction_id}")
def delete_prediction(
    prediction_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    row = (
        db.query(Prediction)
        .filter(Prediction.prediction_id == prediction_id, Prediction.user_id == current_user.user_id)
        .first()
    )
    if not row:
        raise HTTPException(status_code=404, detail="Prediction record not found.")
    db.delete(row)
    db.commit()
    return {"status": "deleted", "prediction_id": prediction_id}


# Never mount project root; only serve compiled frontend/dist so *.pkl files stay strictly private.
FRONTEND_DIST_DIR = os.path.join(PROJECT_ROOT, "frontend", "dist")
FRONTEND_INDEX_HTML = os.path.join(FRONTEND_DIST_DIR, "index.html")
FRONTEND_ASSETS_DIR = os.path.join(FRONTEND_DIST_DIR, "assets")
if os.path.isdir(FRONTEND_ASSETS_DIR):
    app.mount("/assets", StaticFiles(directory=FRONTEND_ASSETS_DIR), name="assets")

app.include_router(api_router, prefix="/api")


# Serve SPA HTML on browser document refresh at /profile, while keeping JSON API compatibility.
@app.get("/profile", include_in_schema=False)
def profile_page_or_api(request: Request, db: Session = Depends(get_db)):
    if "text/html" in request.headers.get("accept", "").lower() and os.path.isfile(FRONTEND_INDEX_HTML):
        return FileResponse(FRONTEND_INDEX_HTML, headers={"Cache-Control": "no-store, no-cache, must-revalidate"})
    return _serialize_user(resolve_user_from_request(request, db))


app.include_router(api_router)

if os.path.isfile(FRONTEND_INDEX_HTML):
    dist_root_real = os.path.realpath(FRONTEND_DIST_DIR)

    @app.get("/", include_in_schema=False)
    @app.get("/{full_path:path}", include_in_schema=False)
    def serve_spa(full_path: str = ""):
        normalized = full_path.lstrip("/")
        if normalized.endswith(".pkl") or normalized.split("/", 1)[0] in {"api", "auth", "docs", "redoc", "openapi.json"}:
            raise HTTPException(status_code=404, detail="Not found.")
        if normalized:
            candidate = os.path.realpath(os.path.join(FRONTEND_DIST_DIR, normalized))
            if candidate.startswith(dist_root_real + os.sep) and os.path.isfile(candidate):
                return FileResponse(candidate)
        return FileResponse(FRONTEND_INDEX_HTML, headers={"Cache-Control": "no-store, no-cache, must-revalidate"})
