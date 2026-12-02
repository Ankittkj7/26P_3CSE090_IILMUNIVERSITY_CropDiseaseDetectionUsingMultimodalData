from pydantic import BaseModel, EmailStr, Field


class RegisterRequest(BaseModel):
    name: str = Field(min_length=2, max_length=100)
    email: EmailStr
    phone: str | None = Field(default=None, min_length=10, max_length=20)
    password: str = Field(min_length=6, max_length=100)


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class PhoneOTPRequest(BaseModel):
    phone: str | None = Field(default=None, min_length=10, max_length=20)


class VerifyOTPRequest(BaseModel):
    phone: str | None = Field(default=None, min_length=10, max_length=20)
    otp: str = Field(min_length=4, max_length=6)


class ResetPasswordRequest(BaseModel):
    phone: str | None = Field(default=None, min_length=10, max_length=20)
    otp: str = Field(min_length=4, max_length=6)
    new_password: str = Field(min_length=6, max_length=100)


class UserResponse(BaseModel):
    id: int
    name: str
    email: str
    phone: str | None = None
    role: str

    class Config:
        from_attributes = True


class TokenResponse(BaseModel):
    access_token: str
    token_type: str
    user: UserResponse
