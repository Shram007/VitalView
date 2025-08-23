from typing import List, Literal, Optional
from pydantic import BaseModel

class HealthResponse(BaseModel):
    status: str
    service: str
    version: str

class Patient(BaseModel):
    id: str
    name: str
    age: int
    sex: Literal['M', 'F', 'X'] = 'X'
    conditions: List[str] = []
    last_visit: str  # ISO date e.g. "2025-08-01"
    notes: Optional[str] = None

class SearchResponse(BaseModel):
    query: str
    results: List[Patient]

class Recommendation(BaseModel):
    patient_id: str
    recommendations: List[str]
