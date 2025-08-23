from typing import List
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
