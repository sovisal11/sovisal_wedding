from datetime import date, datetime
from decimal import Decimal
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, Field, field_validator

INVITE_CODE_PATTERN = r"^[A-HJ-NP-Z2-9]{8}$"


class LoginRequest(BaseModel):
    password: str = Field(max_length=256)


class LoginResponse(BaseModel):
    token: str


class GuestCreate(BaseModel):
    name: str = Field(min_length=1, max_length=160)
    guest_group: str = Field(default="general", max_length=64)
    phone: str = Field(default="", max_length=40)
    occupation: str = Field(default="", max_length=100)
    address: str = Field(default="", max_length=240)
    notes: str = Field(default="", max_length=500)

    @field_validator("name")
    @classmethod
    def strip_name(cls, v: str) -> str:
        cleaned = v.strip()
        if not cleaned:
            raise ValueError("Guest name must contain 1 to 160 characters.")
        return cleaned


class GuestUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=160)
    invite_status: Literal["invited", "not_invited"] | None = None
    guest_group: str | None = Field(default=None, max_length=64)
    phone: str | None = Field(default=None, max_length=40)
    occupation: str | None = Field(default=None, max_length=100)
    address: str | None = Field(default=None, max_length=240)
    notes: str | None = Field(default=None, max_length=500)

    @field_validator("name")
    @classmethod
    def strip_optional_name(cls, v: str | None) -> str | None:
        if v is None:
            return None
        cleaned = v.strip()
        if not cleaned:
            raise ValueError("Guest name must contain 1 to 160 characters.")
        return cleaned


class GuestImportItem(BaseModel):
    sourceId: str = Field(pattern=r"^[a-zA-Z0-9_-]{1,64}$")
    name: str = Field(min_length=1, max_length=160)

    @field_validator("name")
    @classmethod
    def strip_name(cls, v: str) -> str:
        cleaned = v.strip()
        if not cleaned:
            raise ValueError("Imported guest name cannot be empty.")
        return cleaned


class GuestImportRequest(BaseModel):
    guests: list[GuestImportItem] = Field(max_length=500)


class GuestOut(BaseModel):
    id: UUID
    name: str
    invite_code: str
    invite_status: Literal["invited", "not_invited"]
    guest_group: str
    phone: str
    occupation: str
    address: str
    notes: str
    created_at: datetime


class WishSubmitRequest(BaseModel):
    code: str = Field(pattern=INVITE_CODE_PATTERN)
    message: str = Field(min_length=1, max_length=2000)

    @field_validator("message")
    @classmethod
    def strip_message(cls, v: str) -> str:
        cleaned = v.strip()
        if not cleaned:
            raise ValueError("A wish must contain 1 to 2000 characters.")
        return cleaned


class GiftCreate(BaseModel):
    guest_id: UUID | None = None
    contributor_name: str = Field(min_length=1, max_length=160)
    amount_khr: int = Field(default=0, ge=0)
    amount_usd: Decimal = Field(default=Decimal("0.00"), ge=0)
    payment_method: Literal["cash", "khqr"] = "cash"
    notes: str = Field(default="", max_length=500)

    @field_validator("contributor_name")
    @classmethod
    def strip_contributor(cls, v: str) -> str:
        cleaned = v.strip()
        if not cleaned:
            raise ValueError("Contributor name cannot be empty.")
        return cleaned


class GiftUpdate(BaseModel):
    guest_id: UUID | None = None
    contributor_name: str | None = Field(default=None, min_length=1, max_length=160)
    amount_khr: int | None = Field(default=None, ge=0)
    amount_usd: Decimal | None = Field(default=None, ge=0)
    payment_method: Literal["cash", "khqr"] | None = None
    notes: str | None = Field(default=None, max_length=500)


class ScheduleItemCreate(BaseModel):
    event_date: date
    event_time: str = Field(min_length=1, max_length=40)
    title_km: str = Field(min_length=1, max_length=160)
    title_en: str = Field(min_length=1, max_length=160)
    description_km: str = Field(default="", max_length=500)
    description_en: str = Field(default="", max_length=500)
    sort_order: int = 0


class ScheduleItemUpdate(BaseModel):
    event_date: date | None = None
    event_time: str | None = Field(default=None, min_length=1, max_length=40)
    title_km: str | None = Field(default=None, min_length=1, max_length=160)
    title_en: str | None = Field(default=None, min_length=1, max_length=160)
    description_km: str | None = Field(default=None, max_length=500)
    description_en: str | None = Field(default=None, max_length=500)
    sort_order: int | None = None


class EventSettingsUpdate(BaseModel):
    groom_name_en: str | None = None
    groom_name_km: str | None = None
    bride_name_en: str | None = None
    bride_name_km: str | None = None
    groom_father_en: str | None = None
    groom_father_km: str | None = None
    groom_mother_en: str | None = None
    groom_mother_km: str | None = None
    bride_father_en: str | None = None
    bride_father_km: str | None = None
    bride_mother_en: str | None = None
    bride_mother_km: str | None = None
    venue_name_en: str | None = None
    venue_name_km: str | None = None
    address_en: str | None = None
    address_km: str | None = None
    google_maps_url: str | None = None
    ceremony_at: datetime | None = None
    timezone: str | None = None
    visibility: Literal["public", "private"] | None = None
    disallow_duplicate_guest_names: bool | None = None
    cover_image_url: str | None = None
    khqr_usd_url: str | None = None
    khqr_khr_url: str | None = None
