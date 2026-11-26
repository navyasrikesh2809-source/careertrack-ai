from fastapi import APIRouter

from app.api.routes import (
    ai,
    applications,
    auth,
    dashboard,
    health,
    interviews,
    notifications,
    profile,
    resumes,
)
from app.core.config import get_settings


settings = get_settings()
router = APIRouter(prefix=settings.api_v1_prefix)
router.include_router(health.router)
router.include_router(auth.router)
router.include_router(profile.router)
router.include_router(applications.router)
router.include_router(resumes.router)
router.include_router(ai.router)
router.include_router(interviews.router)
router.include_router(dashboard.router)
router.include_router(notifications.router)
