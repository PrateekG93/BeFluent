from pydantic import BaseModel, Field, field_validator
from typing import List, Optional, Literal
from enum import Enum


class SubmissionStatus(str, Enum):
    QUEUED = "queued"
    TRANSCRIBING = "transcribing"
    EVALUATING = "evaluating"
    DONE = "done"
    FAILED = "failed"


# Fixed, closed set of error categories. The LLM must classify every error
# into one of these — this is what makes the "Learn more" resource links
# reliable instead of hallucinated (see resources.py for the category -> URL map).
ErrorCategory = Literal[
    "subject_verb_agreement",
    "tense",
    "preposition",
    "article",
    "word_order",
    "plural_form",
    "pronoun",
    "vocabulary_choice",
    "other",
]


class ErrorItem(BaseModel):
    start_idx: int
    end_idx: int
    original: str
    correction: str
    category: ErrorCategory
    explanation: str

    @field_validator("end_idx")
    @classmethod
    def end_after_start(cls, v, info):
        start = info.data.get("start_idx")
        if start is not None and v <= start:
            raise ValueError("end_idx must be greater than start_idx")
        return v


class Scores(BaseModel):
    grammar: int = Field(ge=1, le=10)
    vocabulary: int = Field(ge=1, le=10)
    fluency: int = Field(ge=1, le=10)
    overall: int = Field(ge=1, le=10)


class LLMEvaluationOutput(BaseModel):
    """Raw shape we require the Groq/Llama call to return. Validated before
    anything derived from it is trusted or persisted."""
    errors: List[ErrorItem]
    corrected_transcript: str
    scores: Scores


class FluencyMetrics(BaseModel):
    words_per_minute: float
    filler_word_count: int
    filler_words: List[str]


class Suggestion(BaseModel):
    category: str
    tip: str
    resource_url: Optional[str] = None


class SubmissionStatusResponse(BaseModel):
    status: SubmissionStatus
    progress: Optional[int] = None


class SubmissionResult(BaseModel):
    submission_id: str
    topic: str
    transcript: str
    duration_seconds: float
    word_count: int
    scores: Scores
    cefr_band: str
    errors: List[ErrorItem]
    corrected_transcript: str
    fluency_metrics: FluencyMetrics
    suggestions: List[Suggestion]


class CreateSubmissionResponse(BaseModel):
    submission_id: str
    status: SubmissionStatus
