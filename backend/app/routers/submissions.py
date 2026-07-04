import os
import uuid
import tempfile
from fastapi import APIRouter, UploadFile, File, Form, BackgroundTasks, HTTPException
from app.database import get_submissions_collection
from app.models import (
    CreateSubmissionResponse,
    SubmissionStatus,
    SubmissionStatusResponse,
    SubmissionResult,
)
from app.tasks import process_submission

router = APIRouter(prefix="/api/submissions", tags=["submissions"])

ALLOWED_EXTENSIONS = {".mp3", ".wav", ".m4a", ".webm", ".ogg"}
MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024  # 5MB, matches the frontend's upload limit


@router.post("", response_model=CreateSubmissionResponse, status_code=202)
async def create_submission(
    background_tasks: BackgroundTasks,
    file: UploadFile = File(...),
    topic: str = Form(...),
):
    ext = os.path.splitext(file.filename or "")[1].lower()
    if ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(400, f"Unsupported file type '{ext}'. Allowed: {sorted(ALLOWED_EXTENSIONS)}")

    contents = await file.read()
    if len(contents) > MAX_FILE_SIZE_BYTES:
        raise HTTPException(400, "File exceeds 5MB limit")

    submission_id = str(uuid.uuid4())

    # Save to a temp path; the background task deletes it when done.
    tmp_path = os.path.join(tempfile.gettempdir(), f"{submission_id}{ext}")
    with open(tmp_path, "wb") as f:
        f.write(contents)

    collection = get_submissions_collection()
    await collection.insert_one({
        "_id": submission_id,
        "status": SubmissionStatus.QUEUED.value,
        "topic": topic,
    })

    background_tasks.add_task(process_submission, submission_id, tmp_path, topic)

    return CreateSubmissionResponse(submission_id=submission_id, status=SubmissionStatus.QUEUED)


@router.get("/{submission_id}/status", response_model=SubmissionStatusResponse)
async def get_status(submission_id: str):
    collection = get_submissions_collection()
    doc = await collection.find_one({"_id": submission_id})
    if doc is None:
        raise HTTPException(404, "Submission not found")

    # Simple linear progress estimate for the frontend's step indicator
    progress_map = {
        SubmissionStatus.QUEUED.value: 10,
        SubmissionStatus.TRANSCRIBING.value: 40,
        SubmissionStatus.EVALUATING.value: 75,
        SubmissionStatus.DONE.value: 100,
        SubmissionStatus.FAILED.value: 0,
    }
    return SubmissionStatusResponse(
        status=doc["status"],
        progress=progress_map.get(doc["status"], 0),
    )


@router.get("/{submission_id}/result", response_model=SubmissionResult)
async def get_result(submission_id: str):
    collection = get_submissions_collection()
    doc = await collection.find_one({"_id": submission_id})
    if doc is None:
        raise HTTPException(404, "Submission not found")
    if doc["status"] != SubmissionStatus.DONE.value:
        raise HTTPException(409, f"Submission is not done yet (status: {doc['status']})")

    return SubmissionResult(
        submission_id=submission_id,
        topic=doc["topic"],
        transcript=doc["transcript"],
        duration_seconds=doc["duration_seconds"],
        word_count=doc["word_count"],
        scores=doc["scores"],
        cefr_band=doc["cefr_band"],
        errors=doc["errors"],
        corrected_transcript=doc["corrected_transcript"],
        fluency_metrics=doc["fluency_metrics"],
        suggestions=doc["suggestions"],
    )
