import type { CreateSubmissionResponse, StatusResponse, SubmissionResult } from '../types';
import { ApiError } from '../types';

// ─── Config ────────────────────────────────────────────────────────────────────

const BASE_URL = import.meta.env.VITE_API_BASE_URL ?? '';
const USE_MOCK = import.meta.env.VITE_USE_MOCK === 'true';

// ─── Mock Data ────────────────────────────────────────────────────────────────

const MOCK_RESULT: SubmissionResult = {
  submission_id: 'mock-001',
  topic: 'Describe a time you solved a difficult problem at work or school.',
  transcript:
    "Last year I was working on a group project for my data structures class. We was supposed to build a hash map implementation from scratch. The problem was that none of my teammates was responding to messages and the deadline was in two days. I decide to split the work into smaller modules and reach out to each person individually. Eventually we managed to complete the project and submit it on time. I learned that communication is very important in team settings.",
  duration_seconds: 72,
  word_count: 89,
  scores: { grammar: 6.5, vocabulary: 7.0, fluency: 7.5, overall: 7.2 },
  cefr_band: 'B2',
  errors: [
    {
      start_idx: 52,
      end_idx: 61,
      original: 'We was',
      correction: 'We were',
      category: 'subject_verb_agreement',
      explanation:
        '"We" requires the plural verb "were", not the singular "was".',
    },
    {
      start_idx: 105,
      end_idx: 130,
      original: 'none of my teammates was',
      correction: 'none of my teammates were',
      category: 'subject_verb_agreement',
      explanation:
        'Although "none" can take either form, "teammates" as the referent makes the plural "were" more natural in modern usage.',
    },
    {
      start_idx: 212,
      end_idx: 221,
      original: 'I decide',
      correction: 'I decided',
      category: 'verb_tense',
      explanation:
        'This narrative is in the past tense; the simple past "decided" is required here.',
    },
  ],
  corrected_transcript:
    "Last year I was working on a group project for my data structures class. We were supposed to build a hash map implementation from scratch. The problem was that none of my teammates were responding to messages and the deadline was in two days. I decided to split the work into smaller modules and reach out to each person individually. Eventually we managed to complete the project and submit it on time. I learned that communication is very important in team settings.",
  fluency_metrics: {
    words_per_minute: 74,
    filler_word_count: 3,
    filler_words: ['um', 'like', 'you know'],
  },
  suggestions: [
    {
      category: 'subject_verb_agreement',
      tip: 'With collective subjects like "none" or "we", always match the verb to the logical subject.',
      resource_url:
        'https://www.grammarly.com/blog/grammar/subject-verb-agreement/',
    },
    {
      category: 'verb_tense',
      tip: 'When telling a past story, keep verbs in the simple past unless describing a state that was ongoing.',
      resource_url: null,
    },
  ],
};

// Mock status progression: after calling createSubmission, simulate pipeline
let mockStatusStep = 0;
const MOCK_STATUS_STEPS: StatusResponse['status'][] = [
  'queued',
  'queued',
  'transcribing',
  'transcribing',
  'evaluating',
  'evaluating',
  'done',
];

// ─── Helpers ──────────────────────────────────────────────────────────────────

async function handleResponse<T>(response: Response): Promise<T> {
  if (!response.ok) {
    let message = `Request failed with status ${response.status}`;
    try {
      const body = await response.json();
      if (body?.detail) message = body.detail;
      else if (body?.message) message = body.message;
    } catch {
      // body wasn't JSON — keep default message
    }
    throw new ApiError(message, response.status);
  }
  return response.json() as Promise<T>;
}

// ─── API Functions ────────────────────────────────────────────────────────────

/**
 * POST /api/submissions
 * Submits audio + topic to kick off the evaluation pipeline.
 */
export async function createSubmission(
  file: Blob,
  topic: string
): Promise<CreateSubmissionResponse> {
  if (USE_MOCK) {
    mockStatusStep = 0;
    await delay(600);
    return { submission_id: 'mock-001', status: 'queued' };
  }

  const form = new FormData();
  form.append('file', file, getFilename(file));
  form.append('topic', topic);

  const response = await fetch(`${BASE_URL}/api/submissions`, {
    method: 'POST',
    body: form,
  });
  return handleResponse<CreateSubmissionResponse>(response);
}

/**
 * GET /api/submissions/{id}/status
 * Polls the pipeline status.
 */
export async function getStatus(id: string): Promise<StatusResponse> {
  if (USE_MOCK) {
    await delay(400);
    const status = MOCK_STATUS_STEPS[Math.min(mockStatusStep, MOCK_STATUS_STEPS.length - 1)];
    mockStatusStep++;
    return { status, progress: Math.min(mockStatusStep * 15, 100) };
  }

  const response = await fetch(`${BASE_URL}/api/submissions/${id}/status`);
  return handleResponse<StatusResponse>(response);
}

/**
 * GET /api/submissions/{id}/result
 * Fetches the full evaluation result. Only call when status === 'done'.
 */
export async function getResult(id: string): Promise<SubmissionResult> {
  if (USE_MOCK) {
    await delay(500);
    return MOCK_RESULT;
  }

  const response = await fetch(`${BASE_URL}/api/submissions/${id}/result`);
  return handleResponse<SubmissionResult>(response);
}

// ─── Utils ────────────────────────────────────────────────────────────────────

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function getFilename(blob: Blob): string {
  if (blob instanceof File) return blob.name;
  // MediaRecorder blobs: guess extension from type
  const ext = blob.type.includes('ogg')
    ? 'ogg'
    : blob.type.includes('mp4') || blob.type.includes('m4a')
    ? 'm4a'
    : blob.type.includes('wav')
    ? 'wav'
    : 'webm';
  return `recording.${ext}`;
}
