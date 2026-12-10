from typing import Generator, Optional

from sqlalchemy import create_engine, text
from sqlalchemy.engine import Engine
from sqlalchemy.orm import Session, sessionmaker

from app.core.config import Settings

_engine: Optional[Engine] = None
_session_factory: Optional[sessionmaker[Session]] = None


def init_db(settings: Settings) -> Engine:
    global _engine, _session_factory
    _engine = create_engine(
        settings.database_url,
        pool_pre_ping=True,
        pool_size=settings.db_pool_size,
        max_overflow=settings.db_max_overflow,
        future=True,
    )
    _session_factory = sessionmaker(
        bind=_engine,
        autoflush=False,
        autocommit=False,
        expire_on_commit=False,
        class_=Session,
    )
    return _engine


def close_db() -> None:
    global _engine, _session_factory
    if _engine is not None:
        _engine.dispose()
    _engine = None
    _session_factory = None


def get_session_factory() -> Optional[sessionmaker[Session]]:
    return _session_factory


def get_db_session() -> Generator[Session, None, None]:
    if _session_factory is None:
        raise RuntimeError("Database session factory is not initialized")
    session = _session_factory()
    try:
        yield session
    finally:
        session.close()


def check_postgres_health() -> tuple[bool, Optional[str]]:
    if _engine is None:
        return False, "Database engine not initialized"
    try:
        with _engine.connect() as conn:
            conn.execute(text("SELECT 1"))
        return True, None
    except Exception as exc:  # noqa: BLE001
        return False, type(exc).__name__
