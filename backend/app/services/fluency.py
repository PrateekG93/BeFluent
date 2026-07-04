import re
from app.models import FluencyMetrics

# Fixed filler-word list, checked case-insensitively. Multi-word phrases are
# listed first so they're matched before their component words.
FILLER_WORDS = [
    "you know", "i mean", "sort of", "kind of",
    "um", "umm", "uh", "uhh", "like", "actually", "basically",
]


def compute_fluency_metrics(transcript: str, duration_seconds: float) -> FluencyMetrics:
    word_count = len(transcript.split())
    minutes = max(duration_seconds / 60.0, 1e-6)  # avoid divide-by-zero
    words_per_minute = round(word_count / minutes, 1)

    lowered = transcript.lower()
    found_fillers: list[str] = []
    total_filler_count = 0

    # Remove multi-word phrases from the text as we count them, so a phrase
    # like "you know" isn't double-counted as containing "know" separately.
    remaining_text = lowered
    for phrase in FILLER_WORDS:
        pattern = r"\b" + re.escape(phrase) + r"\b"
        matches = re.findall(pattern, remaining_text)
        if matches:
            total_filler_count += len(matches)
            found_fillers.append(phrase)
            remaining_text = re.sub(pattern, " ", remaining_text)

    return FluencyMetrics(
        words_per_minute=words_per_minute,
        filler_word_count=total_filler_count,
        filler_words=found_fillers,
    )


def score_to_cefr(overall_score: int) -> str:
    """Maps a 1-10 overall score onto a CEFR band for user-facing display."""
    if overall_score >= 9:
        return "C2 — Mastery"
    if overall_score >= 8:
        return "C1 — Advanced"
    if overall_score >= 6:
        return "B2 — Upper Intermediate"
    if overall_score >= 5:
        return "B1 — Intermediate"
    if overall_score >= 3:
        return "A2 — Elementary"
    return "A1 — Beginner"
