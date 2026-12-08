from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.api.analytics import router as analytics_router
from app.api.calibration import router as calibration_router
from app.api.communication import router as communication_router
from app.api.health import router as health_router
from app.api.ml import router as ml_router
from app.api.simulation import router as simulation_router
from app.api.vocabulary import router as vocabulary_router
from app.api.ws import router as ws_router
from app.core.config import settings
from app.core.logging import logger
from app.database.init_db import init_db


@asynccontextmanager
async def lifespan(_: FastAPI):
    logger.info("Initializing HATSUNE backend (%s)...", settings.ENVIRONMENT)
    init_db()
    logger.info("Database initialized successfully.")
    yield
    logger.info("Shutting down HATSUNE backend.")


app = FastAPI(
    title=settings.PROJECT_NAME,
    description=settings.PROJECT_DESCRIPTION,
    version=settings.VERSION,
    lifespan=lifespan,
    docs_url="/api/docs",
    redoc_url="/api/redoc",
    openapi_url="/api/openapi.json",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(health_router, prefix="/api")
app.include_router(simulation_router, prefix="/api")
app.include_router(ml_router, prefix="/api")
app.include_router(communication_router, prefix="/api")
app.include_router(calibration_router, prefix="/api")
app.include_router(vocabulary_router, prefix="/api")
app.include_router(analytics_router, prefix="/api")
app.include_router(ws_router)
