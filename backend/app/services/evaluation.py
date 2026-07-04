import json
from pydantic import ValidationError
from groq import Groq
from app.config import settings
from app.models import LLMEvaluationOutput

_client: Groq | None = None


def get_groq_client() -> Groq:
    global _client
    if _client is None:
        _client = Groq(api_key=settings.GROQ_API_KEY)
    return _client


SYSTEM_PROMPT = """You are an expert English speaking evaluator, grading a
learner's spoken response for a CEFR-aligned speaking assessment.

You will be given the topic the speaker was asked to address, and the exact
transcript of what they said (produced by automatic speech recognition, so
minor transcription noise is possible).

Evaluate the transcript and respond with ONLY a single JSON object — no
markdown code fences, no preamble, no explanation outside the JSON. The JSON
must match exactly this shape:

{
  "errors": [
    {
      "start_idx": <int, character offset into the transcript where the error starts>,
      "end_idx": <int, character offset where the error ends (exclusive)>,
      "original": "<the exact substring of the transcript at that span>",
      "correction": "<the corrected version of that phrase>",
      "category": "<one of: subject_verb_agreement, tense, preposition, article, word_order, plural_form, pronoun, vocabulary_choice, other>",
      "explanation": "<one sentence explaining the rule, aimed at a language learner>"
    }
  ],
  "corrected_transcript": "<the full transcript rewritten with all errors fixed, natural fluent English>",
  "scores": {
    "grammar": <int 1-10>,
    "vocabulary": <int 1-10>,
    "fluency": <int 1-10>,
    "overall": <int 1-10>
  }
}

Rules:
- start_idx/end_idx MUST be valid character offsets into the exact transcript
  you were given, and spans must not overlap. "original" must exactly equal
  transcript[start_idx:end_idx].
- Only flag genuine grammar/vocabulary errors — do not flag stylistic
  preferences or informal-but-correct spoken English.
- category must be exactly one of the nine listed values — never invent a
  new category.
- Do not evaluate pronunciation (you only have text, not audio) — fluency
  score should reflect sentence coherence and word choice fluency in the
  transcript, not speech sounds.
- Score fairly: 100-200 word spoken responses from language learners
  typically score 5-8 on each dimension unless clearly weaker or stronger.
"""


def _build_user_prompt(topic: str, transcript: str) -> str:
    return (
        f"Topic the speaker was asked to address: {topic}\n\n"
        f"Transcript (evaluate exactly this text):\n\"\"\"\n{transcript}\n\"\"\""
    )


def _extract_json(raw_text: str) -> dict:
    """Groq's free tier doesn't reliably support structured output mode, so
    we prompt for raw JSON directly and defensively strip any markdown
    fences the model adds anyway."""
    text = raw_text.strip()
    if text.startswith("```"):
        text = text.strip("`")
        if text.lower().startswith("json"):
            text = text[4:]
    return json.loads(text.strip())


def _fix_and_filter_errors(errors: list, transcript: str) -> list:
    """
    Heals LLM span errors rather than hard-failing on them.

    The LLM often reports a correct 'original' phrase but wrong start_idx/end_idx
    (index drift — it counts from an earlier position in its context window).
    Strategy:
      1. If transcript[start_idx:end_idx] == original  → keep as-is.
      2. Else search for 'original' in the transcript    → fix the indices.
      3. If not found anywhere                           → drop the error silently.
    After healing, remove any overlapping spans (keep the first by start_idx).
    This way a single bad LLM span never crashes the whole pipeline.
    """
    import logging
    logger = logging.getLogger("fluentfeed")

    healed = []
    for err in errors:
        # Case 1: indices are already correct
        if transcript[err.start_idx:err.end_idx] == err.original:
            healed.append(err)
            continue

        # Case 2: try to find the original text in the transcript
        idx = transcript.find(err.original)
        if idx == -1:
            # Case 3: original phrase not found at all — drop
            logger.warning(
                "Dropping error: '%s' not found in transcript. Skipping.",
                err.original[:60],
            )
            continue

        # Fix the indices in-place (ErrorItem is a Pydantic model — build a new one)
        from app.models import ErrorItem
        try:
            fixed = ErrorItem(
                start_idx=idx,
                end_idx=idx + len(err.original),
                original=err.original,
                correction=err.correction,
                category=err.category,
                explanation=err.explanation,
            )
            healed.append(fixed)
            logger.info(
                "Healed error span: '%s' shifted from [%d:%d] to [%d:%d]",
                err.original[:40], err.start_idx, err.end_idx, idx, idx + len(err.original),
            )
        except Exception as e:
            logger.warning("Could not reconstruct fixed error: %s", e)
            continue

    # Remove overlapping spans (keep earlier by start_idx)
    healed.sort(key=lambda e: e.start_idx)
    deduped = []
    prev_end = -1
    for err in healed:
        if err.start_idx >= prev_end:
            deduped.append(err)
            prev_end = err.end_idx
        else:
            logger.warning(
                "Dropping overlapping error span at [%d:%d]",
                err.start_idx, err.end_idx,
            )

    return deduped


async def evaluate_transcript(topic: str, transcript: str, max_retries: int = 2) -> LLMEvaluationOutput:
    """
    Calls Groq's Llama 3.3 70B with direct JSON prompting, validates the
    response with Pydantic, then heals any LLM index-drift in error spans
    rather than hard-failing. Retries on JSON/schema parse errors.
    """
    client = get_groq_client()
    messages = [
        {"role": "system", "content": SYSTEM_PROMPT},
        {"role": "user", "content": _build_user_prompt(topic, transcript)},
    ]

    last_error: Exception | None = None

    for attempt in range(max_retries + 1):
        completion = client.chat.completions.create(
            model=settings.EVAL_MODEL,
            messages=messages,
            temperature=0.2,
        )
        raw_text = completion.choices[0].message.content

        try:
            parsed = _extract_json(raw_text)
            result = LLMEvaluationOutput.model_validate(parsed)
            # Heal span indices instead of hard-failing on them
            result.errors = _fix_and_filter_errors(result.errors, transcript)
            return result
        except (json.JSONDecodeError, ValidationError) as e:
            last_error = e
            # Give the model a corrective nudge for JSON/schema errors only
            messages.append({"role": "assistant", "content": raw_text})
            messages.append({
                "role": "user",
                "content": (
                    f"That response was invalid: {e}. Respond again with ONLY "
                    f"the corrected JSON object, following the exact schema specified."
                ),
            })

    raise RuntimeError(f"LLM evaluation failed after {max_retries + 1} attempts: {last_error}")
