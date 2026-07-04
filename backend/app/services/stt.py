from groq import Groq
from app.config import settings

_client: Groq | None = None


def get_groq_client() -> Groq:
    global _client
    if _client is None:
        _client = Groq(api_key=settings.GROQ_API_KEY)
    return _client


async def transcribe_audio(file_path: str) -> tuple[str, float]:
    """
    Transcribes the audio file at file_path using Groq's hosted Whisper model.
    Returns (transcript_text, duration_seconds).

    Note: the Groq SDK's transcription call is synchronous under the hood;
    since this always runs inside a FastAPI BackgroundTask (not the request
    path), blocking here does not block incoming requests.
    """
    client = get_groq_client()

    with open(file_path, "rb") as audio_file:
        response = client.audio.transcriptions.create(
            file=audio_file,
            model=settings.STT_MODEL,
            response_format="verbose_json",  # includes segment timing + duration
        )

    transcript = response.text.strip()

    # verbose_json includes a top-level `duration` field (seconds). Fall back
    # to summing segment durations if it's ever missing.
    duration = getattr(response, "duration", None)
    if duration is None:
        segments = getattr(response, "segments", []) or []
        duration = segments[-1]["end"] if segments else 0.0

    return transcript, float(duration)
