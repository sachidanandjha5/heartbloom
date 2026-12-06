from sqlalchemy import create_engine, event, text
from sqlalchemy.orm import DeclarativeBase, sessionmaker

from backend.config import settings


def _normalize_db_url(db_url: str) -> str:
    url = db_url.strip()
    if url.startswith("postgres://"):
        url = "postgresql://" + url[len("postgres://") :]
    if url.startswith("postgresql://") and "+" not in url.split("://", 1)[0]:
        url = "postgresql+pg8000://" + url[len("postgresql://") :]
    return url


def _build_engine(db_url: str):
    normalized_url = _normalize_db_url(db_url)
    connect_args = {"check_same_thread": False} if normalized_url.startswith("sqlite") else {}
    eng = create_engine(normalized_url, connect_args=connect_args, pool_pre_ping=True)

    if db_url.startswith("sqlite"):
        @event.listens_for(eng, "connect")
        def _set_sqlite_pragmas(dbapi_connection, _):
            cursor = dbapi_connection.cursor()
            cursor.execute("PRAGMA foreign_keys=ON;")
            cursor.execute("PRAGMA journal_mode=WAL;")
            cursor.execute("PRAGMA busy_timeout=5000;")
            cursor.close()

    return eng


engine = _build_engine(settings.DATABASE_URL)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


class Base(DeclarativeBase):
    pass


def reconfigure_database(db_url: str) -> None:
    """Allow isolated database URLs in test environments cleanly."""
    global engine
    engine.dispose()
    engine = _build_engine(db_url)
    SessionLocal.configure(bind=engine)


def ensure_schema(target_engine) -> None:
    """Safely add new columns to existing tables without losing stored user records."""
    with target_engine.begin() as conn:
        dialect = conn.dialect.name
        if dialect == "sqlite":
            cols = {row[1] for row in conn.execute(text("PRAGMA table_info(users)")).fetchall()}
            if cols and "password_hash" not in cols:
                conn.execute(text("ALTER TABLE users ADD COLUMN password_hash VARCHAR(255)"))
        else:
            conn.execute(text("ALTER TABLE users ADD COLUMN IF NOT EXISTS password_hash VARCHAR(255)"))


def get_db():
    """FastAPI dependency yielding a transactional SQLAlchemy session."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
