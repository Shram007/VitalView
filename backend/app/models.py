from typing import List, Literal
from pydantic import BaseModel

class HealthResponse(BaseModel):
    status: str
    service: str
    version: str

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

class SearchUsersResponse(BaseModel):
    query: str
    results: List[UserModel]

class UserBundle(BaseModel):
    user: UserModel
    ehr: str
    # FastAPI will emit this as base64 in JSON
    audio_content: bytes
    audio_mime_type: Literal["audio/wav", "audio/mpeg", "audio/mp4", "audio/ogg"] = "audio/wav"
    transcript: str