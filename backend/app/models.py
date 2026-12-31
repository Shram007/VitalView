from typing import Any, Dict, List, Optional

from pydantic import BaseModel, Field


class HealthResponse(BaseModel):
    status: str
    service: str
    version: str
    ai: Optional[str] = Field(default=None, description="The model that writes briefings, when a key is set.")
    voice: bool = Field(default=False, description="Whether ElevenLabs can read briefings aloud.")


class UserModel(BaseModel):
    name: str
    age: int
    gender: str
    mrn: str
    dob: str
    phone: str
    address: str


class PageMeta(BaseModel):
    total: int
    page: int
    page_size: int
    pages: int
    has_next: bool
    has_prev: bool


class UsersPage(BaseModel):
    items: List[UserModel]
    meta: PageMeta


class UserBundle(BaseModel):
    user: UserModel
    record: Dict[str, Any]


class AiBriefing(BaseModel):
    model: str
    sentences: List[str]


class SpeechRequest(BaseModel):
    text: str = Field(min_length=1, max_length=2000)
