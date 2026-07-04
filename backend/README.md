# FluentFeed Backend

FastAPI backend for the FluentFeed speaking evaluation app. Implements the
exact API contract used by the Antigravity-generated frontend.

## Pipeline

```
POST /api/submissions (audio + topic)
        │
        ├─ saves temp audio file, creates Mongo doc (status: queued)
        ├─ kicks off a BackgroundTask, returns immediately
        │
        ▼ (background)
   transcribing  →  Groq Whisper STT
   evaluating    →  Groq Llama 3.3 70B (direct JSON prompting, Pydantic-validated)
                  →  deterministic fluency metrics (words/min, filler words)
                  →  curated resource links attached per error category
        │
        ▼
   done  →  full result available at GET /api/submissions/{id}/result
```

## Setup

1. Create a virtual environment and install dependencies:
   ```bash
   python -m venv venv
   source venv/bin/activate   # on Windows: venv\Scripts\activate
   pip install -r requirements.txt
   ```

2. Copy `.env.example` to `.env` and fill in your real values:
   ```bash
   cp .env.example .env
   ```
   - `GROQ_API_KEY`: your existing Groq key (same one from ResearchMind)
   - `MONGODB_URI`: your existing Atlas cluster's connection string — reuse it,
     just make sure `MONGODB_DB_NAME` is a new name (`fluentfeed`) so this
     project's collections don't mix with ResearchMind's.

3. Run locally:
   ```bash
   uvicorn app.main:app --reload --port 8000
   ```

4. Check it's alive:
   ```bash
   curl http://localhost:8000/health
   ```

## Testing the pipeline manually (before the frontend is wired up)

```bash
# 1. Submit an audio file
curl -X POST http://localhost:8000/api/submissions \
  -F "file=@/path/to/your/test_audio.mp3" \
  -F "topic=Describe a time you solved a difficult problem"

# Response: {"submission_id": "...", "status": "queued"}

# 2. Poll status (repeat until "done")
curl http://localhost:8000/api/submissions/<submission_id>/status

# 3. Get the full result once done
curl http://localhost:8000/api/submissions/<submission_id>/result
```

## Notes on design decisions

- **Direct JSON prompting instead of Groq's structured-output mode** — the
  free tier doesn't support it reliably (same issue you hit on the AI
  Outreach Agent). The prompt demands raw JSON and `evaluation.py` validates
  and retries once if the model returns something malformed.
- **Error spans are re-validated against the actual transcript** — if the
  LLM's `start_idx`/`end_idx`/`original` don't line up with the real
  transcript text, that's treated as a validation failure and retried, not
  silently trusted.
- **Resource links are never LLM-generated** — see `resources.py`. The LLM
  only picks a category from a fixed list; the URL comes from a small,
  hand-verified map.
- **Fluency metrics are computed in Python, not by the LLM** — deterministic,
  free, and consistent across runs.

## Deploying to Railway

Same pattern as your other projects: connect the repo, set the environment
variables from `.env` in Railway's dashboard, and Railway will detect the
`requirements.txt` and run `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
(add this as the start command if it isn't auto-detected).
