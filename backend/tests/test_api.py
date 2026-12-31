import json

import httpx
import pytest
from fastapi.testclient import TestClient

from app import briefing, speech
from app.data import clinical_text, find_record, load_records
from app.main import app

JOHN = "MRN001234"
KEYS = ("OPENAI_API_KEY", "OPENAI_MODEL", "ELEVENLABS_API_KEY", "ELEVENLABS_VOICE_ID")
<<<<<<< HEAD
GOOD = "The patient is here for tingling feet. Blood pressure was 142/88 on January 15, 2024. They take Metformin 500mg twice daily."
=======
GOOD = (
    "The patient is here for tingling feet. Blood pressure was 142/88 on January 15, 2024. "
    "They take Metformin 500mg twice daily."
)
>>>>>>> feat/working-demo

client = TestClient(app)


@pytest.fixture(autouse=True)
def no_keys(monkeypatch):
    for key in KEYS:
        monkeypatch.delenv(key, raising=False)


@pytest.fixture
def openai(monkeypatch):
    """Stands in for OpenAI: answers with `reply`, and keeps what it was sent."""
    monkeypatch.setenv("OPENAI_API_KEY", "test-key")
    fake = {"reply": GOOD, "status": 200, "sent": None}

    def post(url, json, headers, timeout):
        fake["sent"] = {"url": url, "json": json, "headers": headers}
        answer = {"output": [
            {"type": "reasoning", "summary": []},
            {"type": "message", "content": [{"type": "output_text", "text": fake["reply"]}]},
        ]}
        return httpx.Response(fake["status"], json=answer, request=httpx.Request("POST", url))

    monkeypatch.setattr(briefing.httpx, "post", post)
    return fake


def test_health_says_what_is_switched_on(monkeypatch):
    body = client.get("/api/health").json()
    assert (body["status"], body["ai"], body["voice"]) == ("ok", None, False)
    monkeypatch.setenv("OPENAI_API_KEY", "test-key")
    assert client.get("/api/health").json()["ai"] == briefing.DEFAULT_MODEL


def test_users_come_whole_or_in_pages():
    everyone = client.get("/api/users").json()
    assert len(everyone) == len(load_records()) == 82
    page = client.get("/api/users", params={"page": 9, "page_size": 10}).json()
    assert page["items"] == everyone[80:]
    assert page["meta"] == {"total": 82, "page": 9, "page_size": 10, "pages": 9, "has_next": False, "has_prev": True}
    assert client.get("/api/users", params={"page": 0}).status_code == 422


def test_one_user_comes_with_their_own_chart():
    body = client.get(f"/api/users/{JOHN}").json()
    assert body["user"]["name"] == "John Smith"
    assert body["record"]["chief_complaint"] == "Tingling sensation in feet"
    assert client.get("/api/users/nobody").status_code == 404


def test_text_for_the_model_does_not_say_who_the_patient_is():
    for record in load_records():
        text = clinical_text(record)
        who = record["demographics"]
        private = [who[key] for key in ("name", "mrn", "dob", "phone", "address")] + [v["provider"] for v in record["pastVisits"]]
        assert not [value for value in private if value in text]


def test_ai_and_voice_are_off_without_keys():
    assert client.post(f"/api/users/{JOHN}/briefing").status_code == 503
    assert client.post("/api/speech", json={"text": "Hello"}).status_code == 503


def test_model_writes_a_briefing(openai):
    body = client.post(f"/api/users/{JOHN}/briefing").json()
    assert body["model"] == "gpt-6-luna"
    assert body["sentences"][1] == "Blood pressure was 142/88 on January 15, 2024."
    assert openai["sent"]["json"]["store"] is False
    assert "John" not in json.dumps(openai["sent"]["json"])
    assert openai["sent"]["headers"]["Authorization"] == "Bearer test-key"


@pytest.mark.parametrize("reply, invented", [
    ("Blood pressure was 152/88.", "152"),
    ("They take Warfarin daily.", "Warfarin"),
])
def test_a_briefing_with_something_not_in_the_chart_is_dropped(openai, reply, invented):
    openai["reply"] = reply
    response = client.post(f"/api/users/{JOHN}/briefing")
    assert response.status_code == 502
    assert invented in response.json()["detail"]


def test_openai_problems_are_reported_plainly(openai):
    openai["status"] = 401
    response = client.post(f"/api/users/{JOHN}/briefing")
    assert (response.status_code, response.json()["detail"]) == (502, "OpenAI refused the request (401).")
    openai.update(status=200, reply="")
    assert client.post(f"/api/users/{JOHN}/briefing").json()["detail"] == "The model sent back no text."


def test_speech_returns_the_mp3(monkeypatch):
    monkeypatch.setenv("ELEVENLABS_API_KEY", "test-key")
    monkeypatch.setenv("ELEVENLABS_VOICE_ID", "voice")
    seen = {}

    def post(url, **kwargs):
        seen.update(kwargs, url=url)
        return httpx.Response(200, content=b"mp3", request=httpx.Request("POST", url))

    monkeypatch.setattr(speech.httpx, "post", post)
    response = client.post("/api/speech", json={"text": "Hello"})
    assert (response.content, response.headers["content-type"]) == (b"mp3", "audio/mpeg")
    assert seen["url"].endswith("/text-to-speech/voice")
    assert seen["json"] == {"text": "Hello", "model_id": "eleven_multilingual_v2"}
    assert client.post("/api/speech", json={"text": "x" * 2001}).status_code == 422


def test_every_record_number_finds_its_own_record():
    for record in load_records():
        assert find_record(record["demographics"]["mrn"]) is record
