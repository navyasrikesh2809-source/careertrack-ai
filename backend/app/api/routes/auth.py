from datetime import datetime, timezone
import logging
import smtplib
from typing import Any

from fastapi import APIRouter, Depends, HTTPException, Response, status
from sqlalchemy import delete, select
from sqlalchemy.orm import Session

from app.api.dependencies import get_current_token_payload, get_current_user
from app.core.config import get_settings
from app.core.rate_limit import InMemoryRateLimiter
from app.core.security import configured_secret_key, create_access_token
from app.db.session import get_db
from app.models import RevokedToken, User
from app.schemas.auth import (
    ForgotPasswordRequest,
    ForgotPasswordResponse,
    LoginRequest,
    RegisterRequest,
    ResetPasswordRequest,
    TokenResponse,
    UserResponse,
)
from app.services.auth import (
    DuplicateEmailError,
    authenticate_user,
    issue_password_reset_token,
    normalize_email,
    register_user,
    reset_user_password,
)
from app.services.email import send_password_reset_email


logger = logging.getLogger(__name__)
router = APIRouter(prefix="/auth", tags=["authentication"])
register_limiter = InMemoryRateLimiter(max_requests=5, window_seconds=3600)
login_limiter = InMemoryRateLimiter(max_requests=10, window_seconds=60)
logout_limiter = InMemoryRateLimiter(max_requests=20, window_seconds=60)
forgot_password_limiter = InMemoryRateLimiter(max_requests=5, window_seconds=3600)
reset_password_limiter = InMemoryRateLimiter(max_requests=5, window_seconds=3600)
me_limiter = InMemoryRateLimiter(max_requests=60, window_seconds=60)


@router.post(
    "/register",
    response_model=TokenResponse,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(register_limiter)],
)
def register(payload: RegisterRequest, db: Session = Depends(get_db)) -> TokenResponse:
    configured_secret_key()
    try:
        user = register_user(
            db,
            email=str(payload.email),
            password=payload.password,
            full_name=payload.full_name,
        )
    except DuplicateEmailError as exc:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email already exists.",
        ) from exc

    token, _, _ = create_access_token(user.id, user.token_version)
    return TokenResponse(access_token=token, user=user)


@router.post(
    "/login",
    response_model=TokenResponse,
    dependencies=[Depends(login_limiter)],
)
def login(payload: LoginRequest, db: Session = Depends(get_db)) -> TokenResponse:
    configured_secret_key()
    user = authenticate_user(
        db,
        email=str(payload.email),
        password=payload.password,
    )
    if user is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Email or password is incorrect.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    now = datetime.now(timezone.utc)
    db.execute(delete(RevokedToken).where(RevokedToken.expires_at <= now))
    db.commit()
    token, _, _ = create_access_token(user.id, user.token_version)
    return TokenResponse(access_token=token, user=user)


@router.post(
    "/logout",
    status_code=status.HTTP_204_NO_CONTENT,
    dependencies=[Depends(logout_limiter)],
)
def logout(
    payload: dict[str, Any] = Depends(get_current_token_payload),
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Response:
    expires_at = datetime.fromtimestamp(payload["exp"], tz=timezone.utc)
    db.add(
        RevokedToken(
            token_id=payload["jti"],
            user_id=user.id,
            expires_at=expires_at,
        )
    )
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.post(
    "/forgot-password",
    response_model=ForgotPasswordResponse,
    response_model_exclude_none=True,
    status_code=status.HTTP_202_ACCEPTED,
    dependencies=[Depends(forgot_password_limiter)],
)
def forgot_password(
    payload: ForgotPasswordRequest,
    db: Session = Depends(get_db),
) -> ForgotPasswordResponse:
    configured_secret_key()
    settings = get_settings()
    if not settings.smtp_is_configured and settings.app_env != "development":
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Password recovery email is not configured.",
        )

    user = db.scalar(select(User).where(User.email == normalize_email(str(payload.email))))
    reset_token = issue_password_reset_token(db, user) if user is not None else None
    if user is not None and reset_token is not None and settings.smtp_is_configured:
        try:
            send_password_reset_email(user.email, reset_token)
        except (OSError, smtplib.SMTPException) as exc:
            logger.exception("Could not send password reset email")
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail="Password recovery email could not be sent.",
            ) from exc

    development_token = (
        reset_token
        if settings.app_env == "development" and not settings.smtp_is_configured
        else None
    )
    return ForgotPasswordResponse(
        message="If the account exists, password reset instructions will be sent.",
        development_reset_token=development_token,
    )


@router.post(
    "/reset-password",
    status_code=status.HTTP_204_NO_CONTENT,
    dependencies=[Depends(reset_password_limiter)],
)
def reset_password(
    payload: ResetPasswordRequest,
    db: Session = Depends(get_db),
) -> Response:
    configured_secret_key()
    if not reset_user_password(db, token=payload.token, password=payload.password):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="The password reset token is invalid or expired.",
        )
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.get(
    "/me",
    response_model=UserResponse,
    dependencies=[Depends(me_limiter)],
)
def get_me(user: User = Depends(get_current_user)) -> UserResponse:
    return UserResponse.model_validate(user)
