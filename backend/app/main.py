from typing import Any, Dict, List, Optional, Union

from fastapi import FastAPI, HTTPException, Query, Response

from . import briefing, speech
from .data import find_record, list_users as all_users, paginate_list
from .models import AiBriefing, HealthResponse, SpeechRequest, UserBundle, UserModel, UsersPage

app = FastAPI(
    title="Vital View backend (local)",
    version="1.0.0",
    description="Optional. Serves the made-up charts, and can write a briefing with OpenAI and read it with ElevenLabs. "
    "It has no sign-in, so keep it on your own machine.",
)


@app.get("/", include_in_schema=False)
def root():
    return {"message": "Vital View backend running. See /docs for the API."}


@app.get("/api/health", response_model=HealthResponse, tags=["meta"])
def health():
    return HealthResponse(
        status="ok",
        service="vital-view-backend",
        version=app.version,
        ai=briefing.model_name() if briefing.is_ready() else None,
        voice=speech.is_ready(),
    )


@app.get("/api/users", response_model=Union[UsersPage, List[UserModel]], tags=["users"])
def list_users(
    page: Optional[int] = Query(default=None, ge=1, description="Give a page to get a paginated envelope."),
    page_size: int = Query(default=25, ge=1, le=500, description="Used with 'page'."),
):
    users = all_users()
    if page is None:
        return users
    items, meta = paginate_list(users, page=page, page_size=page_size)
    return UsersPage(items=items, meta=meta)


def record_or_404(mrn: str) -> Dict[str, Any]:
    record = find_record(mrn)
    if record is None:
        raise HTTPException(status_code=404, detail="Patient not found")
    return record


@app.get("/api/users/{mrn}", response_model=UserBundle, tags=["users"])
def get_user_bundle(mrn: str):
    record = record_or_404(mrn)
    return UserBundle(user=UserModel(**record["demographics"]), record=record)


@app.post("/api/users/{mrn}/briefing", response_model=AiBriefing, tags=["briefing"])
def write_briefing(mrn: str):
    record = record_or_404(mrn)
    if not briefing.is_ready():
        raise HTTPException(status_code=503, detail="Set OPENAI_API_KEY to write briefings with a model.")
    try:
        return AiBriefing(model=briefing.model_name(), sentences=briefing.write_briefing(record))
    except briefing.BriefingError as error:
        raise HTTPException(status_code=502, detail=str(error)) from error


@app.post("/api/speech", tags=["briefing"], response_class=Response, responses={200: {"content": {"audio/mpeg": {}}}})
def read_aloud(request: SpeechRequest):
    if not speech.is_ready():
        raise HTTPException(status_code=503, detail="Set ELEVENLABS_API_KEY and ELEVENLABS_VOICE_ID to use this voice.")
    try:
        return Response(content=speech.text_to_speech(request.text), media_type="audio/mpeg")
    except speech.SpeechError as error:
        raise HTTPException(status_code=502, detail=str(error)) from error
