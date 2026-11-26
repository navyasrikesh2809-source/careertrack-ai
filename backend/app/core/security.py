from datetime import datetime, timedelta, timezone
import secrets

import jwt
from argon2 import PasswordHasher
from argon2.exceptions import InvalidHashError, VerificationError
from fastapi import HTTPException, status
from jwt import InvalidTokenError

from app.core.config import get_settings


password_hasher = PasswordHasher()


def configured_secret_key() -> str:
    settings = get_settings()
    secret_key = settings.secret_key.get_secret_value() if settings.secret_key else ""
    if len(secret_key) < 32:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Authentication is not configured. Set SECRET_KEY to a random value of at least 32 characters.",
        )
    return secret_key


def hash_password(password: str) -> str:
    return password_hasher.hash(password)


def verify_password(password: str, password_hash: str) -> bool:
    try:
        return password_hasher.verify(password_hash, password)
    except (InvalidHashError, VerificationError):
        return False


def create_access_token(user_id: int, token_version: int) -> tuple[str, str, datetime]:
    settings = get_settings()
    secret_key = configured_secret_key()

    now = datetime.now(timezone.utc)
    expires_at = now + timedelta(minutes=settings.access_token_expire_minutes)
    token_id = secrets.token_urlsafe(24)
    payload = {
        "sub": str(user_id),
        "ver": token_version,
        "jti": token_id,
        "iat": now,
        "exp": expires_at,
        "type": "access",
    }
    token = jwt.encode(payload, secret_key, algorithm="HS256")
    return token, token_id, expires_at


def decode_access_token(token: str) -> dict:
    secret_key = configured_secret_key()

    try:
        payload = jwt.decode(
            token,
            secret_key,
            algorithms=["HS256"],
            options={"require": ["sub", "ver", "jti", "iat", "exp", "type"]},
        )
    except InvalidTokenError as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired access token.",
            headers={"WWW-Authenticate": "Bearer"},
        ) from exc

    if payload.get("type") != "access":
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid access token.",
            headers={"WWW-Authenticate": "Bearer"},
        )
    return payload
