from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.dependencies import get_current_user
from app.db.session import get_db
from app.models import Profile, User
from app.schemas.profile import ProfileResponse, ProfileUpdate


router = APIRouter(prefix="/profile", tags=["profile"])


def build_profile_response(user: User, profile: Profile | None) -> ProfileResponse:
    return ProfileResponse(
        email=user.email,
        full_name=profile.full_name if profile else None,
        headline=profile.headline if profile else None,
        location=profile.location if profile else None,
        phone=profile.phone if profile else None,
        target_role=profile.target_role if profile else None,
        experience_level=profile.experience_level if profile else None,
        linkedin_url=profile.linkedin_url if profile else None,
        portfolio_url=profile.portfolio_url if profile else None,
        github_url=profile.github_url if profile else None,
        bio=profile.bio if profile else None,
    )


@router.get("", response_model=ProfileResponse)
def get_profile(
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ProfileResponse:
    profile = db.scalar(select(Profile).where(Profile.user_id == user.id))
    return build_profile_response(user, profile)


@router.put("", response_model=ProfileResponse)
def update_profile(
    payload: ProfileUpdate,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ProfileResponse:
    profile = db.scalar(select(Profile).where(Profile.user_id == user.id))
    if profile is None:
        profile = Profile(user_id=user.id)
        db.add(profile)

    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(profile, field, value)
    db.commit()
    db.refresh(profile)
    return build_profile_response(user, profile)
