from typing import List, Optional
from .models import Patient

PATIENTS: List[Patient] = [
    Patient(
        id="p1",
        name="Jane Doe",
        age=54,
        sex="F",
        conditions=["Hypertension", "Type 2 Diabetes"],
        last_visit="2025-08-01",
        notes="Monitoring HbA1c; adjust metformin if needed."
    ),
    Patient(
        id="p2",
        name="John Smith",
        age=67,
        sex="M",
        conditions=["Hyperlipidemia", "Atrial Fibrillation"],
        last_visit="2025-07-22",
        notes="On anticoagulation; check INR regularly."
    ),
    Patient(
        id="p3",
        name="Alex Kim",
        age=42,
        sex="X",
        conditions=["Asthma"],
        last_visit="2025-06-30",
        notes="Seasonal exacerbations; ensure inhaler technique."
    ),
    Patient(
        id="p4",
        name="Maria Garcia",
        age=36,
        sex="F",
        conditions=["Migraine"],
        last_visit="2025-07-19",
        notes="Trial prophylaxis; headache diary recommended."
    ),
    Patient(
        id="p5",
        name="Robert Lee",
        age=73,
        sex="M",
        conditions=["CKD Stage 3", "Hypertension"],
        last_visit="2025-08-12",
        notes="Monitor eGFR and potassium; avoid NSAIDs."
    ),
]

def get_patient_by_id(pid: str) -> Optional[Patient]:
    return next((p for p in PATIENTS if p.id == pid), None)
