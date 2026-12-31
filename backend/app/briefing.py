"""Writes a briefing with an OpenAI model, and refuses it when it says something the chart doesn't."""

import os
import re
from typing import Any, Dict, List

import httpx

from .data import clinical_text, load_records

URL = "https://api.openai.com/v1/responses"
DEFAULT_MODEL = "gpt-6-luna"

INSTRUCTIONS = """You turn one patient chart into a spoken briefing for the doctor about to see them.
Use only what the chart says. Do not suggest causes, diagnoses, tests or treatment.
Say first why the patient is here, then any result outside its range, then medicines, allergies and the last visit.
Call them "the patient". Give every result with its date. Write numbers as digits, exactly as the chart has them.
Plain sentences, no headings or lists, at most 120 words."""


class BriefingError(Exception):
    """The message is safe to show on the page."""


def model_name() -> str:
    return os.getenv("OPENAI_MODEL") or DEFAULT_MODEL


def is_ready() -> bool:
    return bool(os.getenv("OPENAI_API_KEY"))


def _numbers(text: str) -> set:
    return {float(number) for number in re.findall(r"\d+(?:\.\d+)?", text)}


def ungrounded(text: str, record: Dict[str, Any]) -> List[str]:
    """Numbers and medicines in the text that this chart doesn't have."""
    chart = clinical_text(record)
    numbers = [f"{number:g}" for number in sorted(_numbers(text) - _numbers(chart))]
    every_medicine = {m["name"] for r in load_records() for m in r["medications"]}
    medicines = [name for name in sorted(every_medicine) if name.lower() in text.lower() and name.lower() not in chart.lower()]
    return numbers + medicines


def _output_text(response: Dict[str, Any]) -> str:
    parts = [
        part.get("text", "")
        for item in response.get("output", [])
        if item.get("type") == "message"
        for part in item.get("content", [])
        if part.get("type") == "output_text"
    ]
    return " ".join("".join(parts).split())


def split_sentences(text: str) -> List[str]:
    return [sentence for sentence in re.split(r"(?<=[.!?])\s+(?=[A-Z])", text.strip()) if sentence]


def write_briefing(record: Dict[str, Any]) -> List[str]:
    body = {
        "model": model_name(),
        "instructions": INSTRUCTIONS,
        "input": clinical_text(record),
        "max_output_tokens": 2000,
        # Ask OpenAI not to keep the exchange for later retrieval.
        "store": False,
    }
    try:
        response = httpx.post(
            URL, json=body, headers={"Authorization": f"Bearer {os.environ['OPENAI_API_KEY']}"}, timeout=60
        )
        response.raise_for_status()
    except httpx.HTTPStatusError as error:
        raise BriefingError(f"OpenAI refused the request ({error.response.status_code}).") from error
    except httpx.HTTPError as error:
        raise BriefingError("OpenAI couldn't be reached.") from error

    text = _output_text(response.json())
    if not text:
        raise BriefingError("The model sent back no text.")
    invented = ungrounded(text, record)
    if invented:
        raise BriefingError(f"The model's briefing was dropped: {', '.join(invented)} is not in this chart.")
    return split_sentences(text)
