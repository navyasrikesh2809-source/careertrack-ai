from datetime import datetime, timedelta, timezone
import hashlib
import secrets

from sqlalchemy import delete, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.security import hash_password, verify_password
from app.models import PasswordResetToken, Profile, User


class DuplicateEmailError(Exception):
    pass


DUMMY_PASSWORD_HASH = hash_password(secrets.token_urlsafe(32))


def normalize_email(email: str) -> str:
    return email.strip().lower()


def register_user(db: Session, *, email: str, password: str, full_name: str) -> User:
    normalized_email = normalize_email(email)
    if db.scalar(select(User.id).where(User.email == normalized_email)) is not None:
        raise DuplicateEmailError

    user = User(
        email=normalized_email,
        hashed_password=hash_password(password),
        profile=Profile(full_name=full_name.strip()),
    )
    db.add(user)
    try:
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        duplicate = db.scalar(select(User.id).where(User.email == normalized_email))
        if duplicate is not None:
            raise DuplicateEmailError from exc
        raise
    db.refresh(user)
    return user


def authenticate_user(db: Session, *, email: str, password: str) -> User | None:
    normalized_email = normalize_email(email)
    user = db.scalar(select(User).where(User.email == normalized_email))
    if user is None:
        verify_password(password, DUMMY_PASSWORD_HASH)
        return None
    if not verify_password(password, user.hashed_password):
        return None
    if not user.is_active:
        return None
    return user


def issue_password_reset_token(db: Session, user: User) -> str:
    token = secrets.token_urlsafe(32)
    token_hash = hashlib.sha256(token.encode("utf-8")).hexdigest()
    now = datetime.now(timezone.utc)
    db.execute(delete(PasswordResetToken).where(PasswordResetToken.user_id == user.id))
    db.add(
        PasswordResetToken(
            token_hash=token_hash,
            user_id=user.id,
            expires_at=now + timedelta(minutes=30),
        )
    )
    db.commit()
    return token


def reset_user_password(db: Session, *, token: str, password: str) -> bool:
    token_hash = hashlib.sha256(token.encode("utf-8")).hexdigest()
    reset_token = db.get(PasswordResetToken, token_hash)
    if reset_token is None or reset_token.used_at is not None:
        return False

    expires_at = reset_token.expires_at
    if expires_at.tzinfo is None:
        expires_at = expires_at.replace(tzinfo=timezone.utc)
    now = datetime.now(timezone.utc)
    if expires_at <= now:
        return False

    user = db.get(User, reset_token.user_id)
    if user is None:
        return False
    reset_token.used_at = now
    user.hashed_password = hash_password(password)
    user.token_version += 1
    db.commit()
    return True
