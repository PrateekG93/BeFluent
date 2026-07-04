import os
import logging
from app.database import get_submissions_collection
from app.models import SubmissionStatus, Suggestion
from app.services.stt import transcribe_audio
from app.services.evaluation import evaluate_transcript
from app.services.fluency import compute_fluency_metrics, score_to_cefr
from app.resources import get_resource_url, CATEGORY_TIPS

logger = logging.getLogger("fluentfeed")


async def process_submission(submission_id: str, file_path: str, topic: str) -> None:
    """
    The full async pipeline: transcribe -> evaluate -> compute fluency ->
    persist. Runs as a FastAPI BackgroundTask so /api/submissions can return
    immediately after accepting the upload.
    """
    collection = get_submissions_collection()

    try:
        # --- Step 1: transcription ---
        await collection.update_one(
            {"_id": submission_id},
            {"$set": {"status": SubmissionStatus.TRANSCRIBING.value}},
        )
        transcript, duration_seconds = await transcribe_audio(file_path)
        word_count = len(transcript.split())

        # --- Step 2: LLM evaluation (grammar/vocab/scores) ---
        await collection.update_one(
            {"_id": submission_id},
            {"$set": {"status": SubmissionStatus.EVALUATING.value}},
        )
        evaluation = await evaluate_transcript(topic, transcript)

        # --- Step 3: fluency metrics (deterministic, no LLM) ---
        fluency = compute_fluency_metrics(transcript, duration_seconds)
        cefr_band = score_to_cefr(evaluation.scores.overall)

        # --- Step 4: build suggestions from curated resource map ---
        seen_categories = set()
        suggestions = []
        for err in evaluation.errors:
            if err.category in seen_categories:
                continue
            seen_categories.add(err.category)
            suggestions.append(
                Suggestion(
                    category=err.category,
                    tip=CATEGORY_TIPS.get(err.category, "Review this phrase for clarity."),
                    resource_url=get_resource_url(err.category),
                ).model_dump()
            )

        # --- Step 5: persist final result ---
        await collection.update_one(
            {"_id": submission_id},
            {
                "$set": {
                    "status": SubmissionStatus.DONE.value,
                    "topic": topic,
                    "transcript": transcript,
                    "duration_seconds": duration_seconds,
                    "word_count": word_count,
                    "scores": evaluation.scores.model_dump(),
                    "cefr_band": cefr_band,
                    "errors": [e.model_dump() for e in evaluation.errors],
                    "corrected_transcript": evaluation.corrected_transcript,
                    "fluency_metrics": fluency.model_dump(),
                    "suggestions": suggestions,
                }
            },
        )

    except Exception:
        logger.exception(f"Submission {submission_id} failed during processing")
        await collection.update_one(
            {"_id": submission_id},
            {"$set": {"status": SubmissionStatus.FAILED.value}},
        )
    finally:
        # Clean up the temp audio file regardless of outcome
        if os.path.exists(file_path):
            os.remove(file_path)
