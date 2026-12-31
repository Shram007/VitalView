import json
from functools import lru_cache
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

from .models import PageMeta, UserModel

# The same file the page uses.
PATIENTS_PATH = Path(__file__).resolve().parents[2] / "data" / "patients.json"


@lru_cache
def load_records() -> List[Dict[str, Any]]:
    """The made-up charts, in order."""
    return json.loads(PATIENTS_PATH.read_text(encoding="utf-8"))


def find_record(mrn: str) -> Optional[Dict[str, Any]]:
    return next((r for r in load_records() if r["demographics"]["mrn"] == mrn), None)


def list_users() -> List[UserModel]:
    return [UserModel(**record["demographics"]) for record in load_records()]


def paginate_list(items: List[Any], page: int, page_size: int) -> Tuple[List[Any], PageMeta]:
    total = len(items)
    pages = max((total + page_size - 1) // page_size, 1)
    page = max(min(page, pages), 1)  # clamp
    start = (page - 1) * page_size
    meta = PageMeta(
        total=total,
        page=page,
        page_size=page_size,
        pages=pages,
        has_next=page < pages,
        has_prev=page > 1,
    )
    return items[start : start + page_size], meta


def clinical_text(record: Dict[str, Any]) -> str:
    """The chart as plain text for a model, without anything that says who the patient is.

    Left out: name, record number, date of birth, phone, address and provider names.
    """
    v = record["vitals"]
    lines = [
        f"Patient: age {record['demographics']['age']}, {record['demographics']['gender'].lower()}",
        f"Reason for visit: {record.get('chief_complaint') or 'not given'}",
        f"Vitals on {v['lastUpdated'][:10]}: blood pressure {v['bloodPressure']}, heart rate {v['heartRate']} bpm, "
        f"temperature {v['temperature']} F, weight {v['weight']} lbs, height {v['height']} in",
    ]
    lines += [f"Medicine: {m['name']} {m['dosage']} {m['frequency']}, since {m['prescribedDate']}" for m in record["medications"]]
    lines += [f"Allergy: {a}" for a in record["allergies"]]
    lines += [f"Visit on {p['date']}: {p['diagnosis']}. {p['treatment']}" for p in record["pastVisits"]]
    lines += [f"Lab on {lab['date']}: {lab['test']} {lab['result']}, range {lab['normalRange']}" for lab in record["labResults"]]
    return "\n".join(lines)
