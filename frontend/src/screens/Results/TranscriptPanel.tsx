import { useState, useCallback } from 'react';
import type { GrammarError, Suggestion } from '../../types';
import ErrorPopover from './ErrorPopover';

interface Props {
  transcript: string;
  errors: GrammarError[];
  suggestions: Suggestion[];
}

interface Segment {
  text: string;
  error?: GrammarError;
}

/**
 * Splits transcript into plain and error segments based on character offsets.
 * Overlapping errors are de-overlapped by taking the first encountered.
 */
function buildSegments(transcript: string, errors: GrammarError[]): Segment[] {
  if (!errors.length) return [{ text: transcript }];

  // Sort errors by start_idx, remove overlaps
  const sorted = [...errors].sort((a, b) => a.start_idx - b.start_idx);
  const deduped: GrammarError[] = [];
  let cursor = 0;
  for (const err of sorted) {
    if (err.start_idx >= cursor) {
      deduped.push(err);
      cursor = err.end_idx;
    }
  }

  const segments: Segment[] = [];
  let pos = 0;
  for (const err of deduped) {
    if (pos < err.start_idx) {
      segments.push({ text: transcript.slice(pos, err.start_idx) });
    }
    segments.push({
      text: transcript.slice(err.start_idx, err.end_idx),
      error: err,
    });
    pos = err.end_idx;
  }
  if (pos < transcript.length) {
    segments.push({ text: transcript.slice(pos) });
  }
  return segments;
}

export default function TranscriptPanel({ transcript, errors, suggestions }: Props) {
  const [openErrorIdx, setOpenErrorIdx] = useState<number | null>(null);
  const segments = buildSegments(transcript, errors);

  const handleToggleError = useCallback((idx: number) => {
    setOpenErrorIdx((prev) => (prev === idx ? null : idx));
  }, []);

  const handleClosePopover = useCallback(() => {
    setOpenErrorIdx(null);
  }, []);

  return (
    <div>
      <h3 className="font-body font-medium text-xs text-ink-secondary uppercase tracking-wider mb-3">
        Your Transcript
      </h3>

      {/* Zero-error celebratory state */}
      {errors.length === 0 && (
        <div className="flex items-center gap-2 mb-4 bg-accent-positive/10 border border-accent-positive/30 rounded-card-sm px-4 py-3">
          <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true">
            <circle cx="9" cy="9" r="8" stroke="#4F8A6D" strokeWidth="1.5" />
            <path d="M5 9l3 3 5-5" stroke="#4F8A6D" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <p className="font-body text-sm font-medium text-accent-positive">
            No grammar issues found — nice work.
          </p>
        </div>
      )}

      {/* Transcript body */}
      <div className="font-body text-[1.05rem] text-ink-primary leading-loose tracking-wide">
        {segments.map((seg, i) =>
          seg.error ? (
            <span
              key={i}
              className="relative inline"
            >
              <button
                type="button"
                aria-label={`Grammar error: "${seg.error.original}". Click for details.`}
                aria-expanded={openErrorIdx === i}
                aria-haspopup="true"
                onClick={() => handleToggleError(i)}
                className="error-underline bg-transparent border-none font-inherit text-inherit cursor-pointer"
                style={{ font: 'inherit', display: 'inline' }}
              >
                {seg.text}
              </button>

              {openErrorIdx === i && (
                <ErrorPopover
                  error={seg.error}
                  suggestions={suggestions}
                  onClose={handleClosePopover}
                />
              )}
            </span>
          ) : (
            <span key={i}>{seg.text}</span>
          )
        )}
      </div>

      {errors.length > 0 && (
        <p className="mt-4 text-xs text-ink-secondary font-body">
          <span className="text-accent-correction font-medium">{errors.length} grammar {errors.length === 1 ? 'issue' : 'issues'}</span>
          {' '}highlighted. Tap or hover each underlined phrase for details.
        </p>
      )}
    </div>
  );
}
