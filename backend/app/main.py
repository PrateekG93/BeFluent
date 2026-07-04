import logging
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.config import settings
from app.database import ping
from app.routers import submissions

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("fluentfeed")

app = FastAPI(title="FluentFeed API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(submissions.router)


@app.on_event("startup")
async def startup_event():
    try:
        await ping()
        logger.info("Connected to MongoDB successfully.")
    except Exception as e:
        logger.error(f"Could not connect to MongoDB on startup: {e}")


@app.get("/health")
async def health():
    return {"status": "ok"}
