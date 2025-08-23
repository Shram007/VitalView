# backend/app/users_only.py
from typing import Dict, Any, List, Tuple
from .models import UserModel, PageMeta
import json
import os

# Default path; can be overridden via env var if needed.
EHR_USERS_PATH = os.getenv("EHR_USERS_PATH", "./EHR_data/us_patients_100.json")


def load_ehr_dataset(filepath: str = EHR_USERS_PATH) -> List[Dict[str, Any]]:
    """
    Load an EHR JSON file expected to contain a list of records.
    Each record may have a 'demographics' field or demographics at top-level.
    """
    with open(filepath, "r") as f:
        data = json.load(f)
    # Normalize to a list
    if isinstance(data, dict):
        data = [data]
    if not isinstance(data, list):
        raise ValueError("EHR file must contain a list or an object")
    return data


def to_usermodel_from_demographics(demo: Dict[str, Any]) -> UserModel:
    """
    Map common demographic keys to our UserModel schema, with safe fallbacks.
    """
    # Some datasets split first/last vs full name; normalize
    name = (
        demo.get("name")
        or " ".join([demo.get("first_name", ""), demo.get("last_name", "")]).strip()
        or demo.get("full_name", "")
        or "Unknown"
    )
    age = int(demo.get("age") or demo.get("Age") or 0)
    gender = str(demo.get("gender") or demo.get("sex") or "other")
    mrn = str(demo.get("mrn") or demo.get("MRN") or demo.get("id") or "")
    dob = str(demo.get("dob") or demo.get("date_of_birth") or "")
    phone = str(demo.get("phone") or demo.get("phone_number") or "")
    address = str(
        demo.get("address")
        or ", ".join(
            filter(None, [demo.get("street"), demo.get("city"), demo.get("state"), demo.get("zip")])
        )
        or ""
    )
    return UserModel(name=name, age=age, gender=gender, mrn=mrn, dob=dob, phone=phone, address=address)


def list_all_users_from_ehr(filepath: str = EHR_USERS_PATH) -> List[UserModel]:
    """
    Load all users from EHR; raises if file missing/invalid.
    """
    data = load_ehr_dataset(filepath)
    users: List[UserModel] = []
    for rec in data:
        demo = rec.get("demographics", rec)
        users.append(to_usermodel_from_demographics(demo))
    return users



def paginate_list(items: List[Any], page: int, page_size: int) -> Tuple[List[Any], PageMeta]:
    total = len(items)
    if page_size <= 0:
        page_size = total if total > 0 else 1
    pages = max((total + page_size - 1) // page_size, 1)
    page = max(min(page, pages), 1)  # clamp
    start = (page - 1) * page_size
    end = start + page_size
    slice_ = items[start:end]
    meta = PageMeta(
        total=total,
        page=page,
        page_size=page_size,
        pages=pages,
        has_next=page < pages,
        has_prev=page > 1,
    )
    return slice_, meta


def contextualize_record(record: Dict[str, Any]) -> str:
    """
    Optional helper: turn vitals/meds/allergies/visits/labs of a single EHR record
    into readable text. (Works with the structure in us_patients_100.json.)
    """
    parts: List[str] = []

    # Vitals
    v = record.get("vitals") or {}
    if v:
        vitals_text = (
            f"Vitals last updated {v.get('lastUpdated', 'N/A')}: "
            f"Blood pressure {v.get('bloodPressure', 'N/A')}, "
            f"heart rate {v.get('heartRate', 'N/A')} bpm, "
            f"temperature {v.get('temperature', 'N/A')}°F, "
            f"weight {v.get('weight', 'N/A')} lbs, "
            f"height {v.get('height', 'N/A')} in."
        )
        parts.append(vitals_text)

    # Medications
    meds = record.get("medications") or []
    if meds:
        med_list = [
            f"{m.get('name','?')} {m.get('dosage','?')} {m.get('frequency','?')} (since {m.get('prescribedDate','?')})"
            for m in meds
        ]
        parts.append("Current medications: " + "; ".join(med_list))

    # Allergies
    allergies = record.get("allergies") or []
    if allergies:
        parts.append("Allergies: " + ", ".join(allergies))

    # Past Visits
    visits = record.get("pastVisits") or []
    if visits:
        visit_list = [
            f"On {v.get('date','?')}, diagnosed with {v.get('diagnosis','?')}, "
            f"treated with {v.get('treatment','?')} by {v.get('provider','?')}"
            for v in visits
        ]
        parts.append("Past visits: " + " | ".join(visit_list))

    # Lab Results
    labs = record.get("labResults") or []
    if labs:
        lab_list = [
            f"{l.get('test','?')} was {l.get('result','?')} on {l.get('date','?')} "
            f"(normal {l.get('normalRange','?')})"
            for l in labs
        ]
        parts.append("Lab results: " + "; ".join(lab_list))

    return "\n".join(parts)
