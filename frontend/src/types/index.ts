// ─── API Response Types ────────────────────────────────────────────────────────

export type SubmissionStatus =
  | 'queued'
  | 'transcribing'
  | 'evaluating'
  | 'done'
  | 'failed';

export interface CreateSubmissionResponse {
  submission_id: string;
  status: 'queued';
}

export interface StatusResponse {
  status: SubmissionStatus;
  progress?: number; // 0–100, optional
}

export interface GrammarError {
  start_idx: number;
  end_idx: number;
  original: string;
  correction: string;
  category: string; // e.g. "subject_verb_agreement"
  explanation: string;
}

export interface Scores {
  grammar: number;
  vocabulary: number;
  fluency: number;
  overall: number;
}

export interface FluencyMetrics {
  words_per_minute: number;
  filler_word_count: number;
  filler_words: string[];
}

export interface Suggestion {
  category: string;
  tip: string;
  resource_url: string | null;
}

export interface SubmissionResult {
  submission_id: string;
  topic: string;
  transcript: string;
  duration_seconds: number;
  word_count: number;
  scores: Scores;
  cefr_band: string; // e.g. "B2"
  errors: GrammarError[];
  corrected_transcript: string;
  fluency_metrics: FluencyMetrics;
  suggestions: Suggestion[];
}

// ─── API Error ─────────────────────────────────────────────────────────────────

export class ApiError extends Error {
  public readonly status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

// ─── App State ─────────────────────────────────────────────────────────────────

export type AppScreen = 'input' | 'processing' | 'results';

export interface AppState {
  screen: AppScreen;
  submissionId: string | null;
  topic: string;
  result: SubmissionResult | null;
}
