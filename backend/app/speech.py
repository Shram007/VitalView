"""Reads text aloud with ElevenLabs. Without a key the page uses the browser's own voice."""

import os

import httpx

URL = "https://api.elevenlabs.io/v1/text-to-speech/{voice}"
MODEL = "eleven_multilingual_v2"


class SpeechError(Exception):
    """The message is safe to show on the page."""


def is_ready() -> bool:
    return bool(os.getenv("ELEVENLABS_API_KEY") and os.getenv("ELEVENLABS_VOICE_ID"))


def text_to_speech(text: str) -> bytes:
    """Returns the text as an MP3."""
    try:
        response = httpx.post(
            URL.format(voice=os.environ["ELEVENLABS_VOICE_ID"]),
            params={"output_format": "mp3_44100_128"},
            headers={"xi-api-key": os.environ["ELEVENLABS_API_KEY"]},
            json={"text": text, "model_id": MODEL},
            timeout=60,
        )
        response.raise_for_status()
    except httpx.HTTPStatusError as error:
        raise SpeechError(f"ElevenLabs refused the request ({error.response.status_code}).") from error
    except httpx.HTTPError as error:
        raise SpeechError("ElevenLabs couldn't be reached.") from error
    return response.content
