import os
from dataclasses import dataclass

BACKEND_DIR = os.path.dirname(os.path.abspath(__file__))
PROJECT_ROOT = os.path.dirname(BACKEND_DIR)


def _load_dotenv() -> None:
    """Load key=value pairs from backend/.env or root .env without overriding OS env."""
    for env_path in (os.path.join(BACKEND_DIR, ".env"), os.path.join(PROJECT_ROOT, ".env")):
        if not os.path.isfile(env_path):
            continue
        with open(env_path, "r", encoding="utf-8") as fp:
            for raw_line in fp:
                line = raw_line.strip()
                if not line or line.startswith("#") or "=" not in line:
                    continue
                key, val = line.split("=", 1)
                os.environ.setdefault(key.strip(), val.strip().strip('"').strip("'"))


_load_dotenv()


def _as_bool(value: str | None, default: bool = False) -> bool:
    return default if value is None else value.strip().lower() in {"1", "true", "yes", "on"}


@dataclass(frozen=True)
class Settings:
    ENV: str
    IS_PRODUCTION: bool
    SECRET_KEY: str
    ACCESS_TOKEN_EXPIRE_HOURS: int
    COOKIE_SECURE: bool
    DATABASE_URL: str
    FRONTEND_URL: str
    BACKEND_URL: str
    CORS_ORIGINS: list[str]
    EMAIL_HOST: str
    EMAIL_PORT: int
    EMAIL_USERNAME: str
    EMAIL_PASSWORD: str
    EMAIL_FROM: str
    EMAIL_USE_TLS: bool


def get_settings() -> Settings:
    env = os.getenv("ENVIRONMENT", "development").strip().lower()
    is_vercel = bool(os.getenv("VERCEL"))
    is_prod = env == "production" or is_vercel

    secret_key = os.getenv("SECRET_KEY", "").strip()
    if not secret_key:
        secret_dir = "/tmp" if is_vercel else BACKEND_DIR
        secret_file = os.path.join(secret_dir, ".secret_key")
        if os.path.isfile(secret_file):
            with open(secret_file, "r", encoding="utf-8") as fp:
                secret_key = fp.read().strip()
        if not secret_key:
            if env == "production" and not is_vercel:
                raise RuntimeError("SECRET_KEY must be configured in production.")
            import secrets

            secret_key = secrets.token_urlsafe(48)
            try:
                with open(secret_file, "w", encoding="utf-8") as fp:
                    fp.write(secret_key)
            except OSError:
                pass

    if is_vercel:
        default_db = "sqlite:////tmp/heart_app.db"
    else:
        default_db = f"sqlite:///{os.path.join(BACKEND_DIR, 'heart_app.db').replace(os.sep, '/')}"

    vercel_url = os.getenv("VERCEL_URL", "").strip()
    default_origin = f"https://{vercel_url}" if vercel_url else "http://127.0.0.1:8000"
    frontend_url = os.getenv("FRONTEND_URL", "http://localhost:5173" if not is_vercel else default_origin).strip().rstrip("/")
    backend_url = os.getenv("BACKEND_URL", default_origin).strip().rstrip("/")
    cors_raw = os.getenv(
        "CORS_ORIGINS",
        f"{frontend_url},{default_origin},http://127.0.0.1:5173,http://localhost:5173,http://127.0.0.1:8000,http://localhost:8000",
    )
    cors_origins = list(dict.fromkeys(o.strip().rstrip("/") for o in cors_raw.split(",") if o.strip()))

    return Settings(
        ENV=env,
        IS_PRODUCTION=is_prod,
        SECRET_KEY=secret_key,
        ACCESS_TOKEN_EXPIRE_HOURS=int(os.getenv("ACCESS_TOKEN_EXPIRE_HOURS", "24")),
        COOKIE_SECURE=_as_bool(os.getenv("COOKIE_SECURE"), default=is_prod),
        DATABASE_URL=os.getenv("DATABASE_URL", default_db).strip(),
        FRONTEND_URL=frontend_url,
        BACKEND_URL=backend_url,
        CORS_ORIGINS=cors_origins,
        EMAIL_HOST=os.getenv("EMAIL_HOST", "").strip(),
        EMAIL_PORT=int(os.getenv("EMAIL_PORT", "587")),
        EMAIL_USERNAME=os.getenv("EMAIL_USERNAME", "").strip(),
        EMAIL_PASSWORD=os.getenv("EMAIL_PASSWORD", "").strip(),
        EMAIL_FROM=(
            os.getenv("EMAIL_FROM", "").strip()
            or os.getenv("EMAIL_USERNAME", "").strip()
            or "noreply@heartbloom.local"
        ),
        EMAIL_USE_TLS=_as_bool(os.getenv("EMAIL_USE_TLS"), default=True),
    )


settings = get_settings()
