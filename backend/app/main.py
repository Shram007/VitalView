from typing import List
from fastapi import FastAPI, HTTPException, Query
from .models import HealthResponse, UsersPage, UserModel
from .data import paginate_list, list_all_users_from_ehr
from typing import Union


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


@app.get(
    "/api/users",
    response_model=Union[List[UserModel], UsersPage],
    tags=["users"]
)
def list_users(
    page: int | None = Query(default=None, ge=1, description="If provided, returns a paginated envelope."),
    page_size: int = Query(default=25, ge=1, le=500, description="Page size when 'page' is provided."),
    all: bool = Query(False, description="If true, return all users as a single array (ignores pagination).")
):
    users = list_all_users_from_ehr()
    if all and page is None:
        # legacy/simple mode: return the raw array
        return users
    if page is None:
        # no page → return array (raw)
        return users
    items, meta = paginate_list(users, page=page, page_size=page_size)
    return UsersPage(items=items, meta=meta)


# @app.get("/api/patients/{patient_id}", response_model=Patient, tags=["patients"])
# def get_patient(patient_id: str):
#     patient = get_patient_by_id(patient_id)
#     if not patient:
#         raise HTTPException(status_code=404, detail="Patient not found")
#     return patient


# @app.get("/api/recommendations", response_model=Recommendation, tags=["copilot"])
# def recommendations(patient_id: str = Query(..., description="Patient ID for suggestions")):
#     patient = get_patient_by_id(patient_id)
#     if not patient:
#         raise HTTPException(status_code=404, detail="Patient not found")
#     # Dummy copilot-ish suggestions
#     recs = [
#         "Review current medications for interactions.",
#         "Consider ordering routine labs (BMP, CBC, lipid panel).",
#         "Schedule follow-up within 4–6 weeks."
#     ]
#     # Add a condition-aware suggestion
#     if "Hypertension" in patient.conditions:
#         recs.append("Assess home BP logs and reinforce low-sodium diet.")
#     if "Type 2 Diabetes" in patient.conditions:
#         recs.append("Recheck HbA1c; discuss diet and exercise adherence.")
#     return Recommendation(patient_id=patient_id, recommendations=recs)
