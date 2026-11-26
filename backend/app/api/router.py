from fastapi import APIRouter

from app.api.routes import auth, health, profile
from app.core.config import get_settings


settings = get_settings()
router = APIRouter(prefix=settings.api_v1_prefix)
router.include_router(health.router)
router.include_router(auth.router)
router.include_router(profile.router)
