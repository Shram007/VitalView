from typing import List
from fastapi import FastAPI, HTTPException, Query
from .models import HealthResponse, Patient, SearchResponse, Recommendation
from .data import PATIENTS, get_patient_by_id

app = FastAPI(
    title="Doctor Copilot Backend (Local)",
    version="0.1.0",
    description="Local-only demo backend for a doctor copilot MVP."
)

@app.get("/", include_in_schema=False)
def root():
    return {"message": "Doctor Copilot backend running. See /docs for API."}

@app.get("/api/health", response_model=HealthResponse, tags=["meta"])
def health():
    return HealthResponse(status="ok", service="doctor-copilot-backend", version="0.1.0")

@app.get("/api/patients", response_model=List[Patient], tags=["patients"])
def list_patients():
    return PATIENTS

@app.get("/api/patients/{patient_id}", response_model=Patient, tags=["patients"])
def get_patient(patient_id: str):
    patient = get_patient_by_id(patient_id)
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")
    return patient

@app.get("/api/search", response_model=SearchResponse, tags=["search"])
def search(query: str = Query(..., min_length=1, description="Search by name, id, or condition")):
    q = query.lower().strip()
    results = [
        p for p in PATIENTS
        if q in p.name.lower()
        or q in p.id.lower()
        or any(q in c.lower() for c in p.conditions)
    ]
    return SearchResponse(query=query, results=results)

@app.get("/api/recommendations", response_model=Recommendation, tags=["copilot"])
def recommendations(patient_id: str = Query(..., description="Patient ID for suggestions")):
    patient = get_patient_by_id(patient_id)
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")
    # Dummy copilot-ish suggestions
    recs = [
        "Review current medications for interactions.",
        "Consider ordering routine labs (BMP, CBC, lipid panel).",
        "Schedule follow-up within 4–6 weeks."
    ]
    # Add a condition-aware suggestion
    if "Hypertension" in patient.conditions:
        recs.append("Assess home BP logs and reinforce low-sodium diet.")
    if "Type 2 Diabetes" in patient.conditions:
        recs.append("Recheck HbA1c; discuss diet and exercise adherence.")
    return Recommendation(patient_id=patient_id, recommendations=recs)
