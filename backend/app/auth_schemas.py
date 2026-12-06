from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator


class AuthInput(BaseModel):
    model_config = ConfigDict(extra="forbid")


class RegisterRequest(AuthInput):
    name: str = Field(min_length=1, max_length=80)
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)

    @field_validator("name", mode="before")
    @classmethod
    def trim_name(cls, value: str) -> str:
        return value.strip() if isinstance(value, str) else value

    @field_validator("email", mode="before")
    @classmethod
    def normalize_email(cls, value: str) -> str:
        return value.strip().lower() if isinstance(value, str) else value


class LoginRequest(AuthInput):
    email: EmailStr
    password: str = Field(min_length=1, max_length=128)

    @field_validator("email", mode="before")
    @classmethod
    def normalize_email(cls, value: str) -> str:
        return value.strip().lower() if isinstance(value, str) else value


class UserRead(BaseModel):
    id: int
    name: str
    email: EmailStr


class TokenRead(BaseModel):
    access_token: str
    token_type: str = "bearer"
    expires_in: int
