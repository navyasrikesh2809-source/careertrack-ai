from fastapi import APIRouter

from app.api.routes import health
from app.core.config import get_settings


settings = get_settings()
router = APIRouter(prefix=settings.api_v1_prefix)
router.include_router(health.router)
