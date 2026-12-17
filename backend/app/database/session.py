import os
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession, async_sessionmaker
from sqlalchemy.orm import declarative_base
from app.config import settings

os.makedirs(settings.UPLOAD_DIR, exist_ok=True)
os.makedirs(os.path.join(settings.UPLOAD_DIR, "prescriptions"), exist_ok=True)
os.makedirs(os.path.join(settings.UPLOAD_DIR, "records"), exist_ok=True)

db_url = settings.DATABASE_URL
connect_args = {}
if db_url.startswith("postgresql+asyncpg://"):
    # Strip ?sslmode=... if present because asyncpg expects 'ssl' in connect_args
    base_url = db_url.split("?")[0]
    is_local = any(host in base_url for host in ("@db:", "@db/", "@localhost", "@127.0.0.1"))
    if not is_local or "sslmode=require" in db_url:
        connect_args["ssl"] = "require"
    else:
        connect_args["ssl"] = False
    db_url = base_url

engine = create_async_engine(
    db_url,
    echo=False,
    future=True,
    connect_args=connect_args,
)

AsyncSessionLocal = async_sessionmaker(
    bind=engine,
    class_=AsyncSession,
    expire_on_commit=False,
    autoflush=False,
)

Base = declarative_base()


async def get_db():
    async with AsyncSessionLocal() as session:
        try:
            yield session
        finally:
            await session.close()