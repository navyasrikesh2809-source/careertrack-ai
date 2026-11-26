from pydantic import BaseModel, ConfigDict, EmailStr, Field


class ProfileUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    full_name: str | None = Field(default=None, max_length=200)
    headline: str | None = Field(default=None, max_length=300)
    location: str | None = Field(default=None, max_length=200)
    phone: str | None = Field(default=None, max_length=40)
    target_role: str | None = Field(default=None, max_length=200)
    experience_level: str | None = Field(default=None, max_length=80)
    linkedin_url: str | None = Field(default=None, max_length=500)
    portfolio_url: str | None = Field(default=None, max_length=500)
    github_url: str | None = Field(default=None, max_length=500)
    bio: str | None = None


class ProfileResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    email: EmailStr
    full_name: str | None
    headline: str | None
    location: str | None
    phone: str | None
    target_role: str | None
    experience_level: str | None
    linkedin_url: str | None
    portfolio_url: str | None
    github_url: str | None
    bio: str | None
