from fastapi import APIRouter, status
from fastapi.responses import JSONResponse

from app.db.session import database_status
from app.schemas.health import HealthResponse, ReadinessResponse


router = APIRouter(prefix="/health", tags=["health"])


@router.get("", response_model=HealthResponse)
async def health() -> HealthResponse:
    return HealthResponse(status="ok")


@router.get("/ready", response_model=ReadinessResponse)
async def readiness() -> JSONResponse:
    database = database_status()
    response = ReadinessResponse(
        status="ready",
        application="ready",
        dependencies={
            "database": database,
            "object_storage": "not_configured",
            "ai_provider": "not_configured",
        },
    )
    if any(value not in {"configured", "available"} for value in response.dependencies.values()):
        response.status = "not_ready"
        response.application = "ready"
        return JSONResponse(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            content=response.model_dump(),
        )
    return JSONResponse(status_code=status.HTTP_200_OK, content=response.model_dump())
