from motor.motor_asyncio import AsyncIOMotorClient
from app.config import settings

_client: AsyncIOMotorClient | None = None


def get_client() -> AsyncIOMotorClient:
    global _client
    if _client is None:
        _client = AsyncIOMotorClient(settings.MONGODB_URI)
    return _client


def get_db():
    """Returns the FluentAI database (separate from your other projects'
    databases, even on the same Atlas cluster)."""
    return get_client()[settings.MONGODB_DB_NAME]


def get_submissions_collection():
    return get_db()["submissions"]


async def ping():
    """Call on startup to fail fast if the Mongo URI is wrong."""
    await get_client().admin.command("ping")
