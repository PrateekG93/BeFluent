import { useCallback, useState } from 'react';
import { usePolling } from '../../hooks/usePolling';
import type { SubmissionStatus } from '../../types';

interface Props {
  submissionId: string;
  onDone: () => void;
  onRetry: () => void;
}

type StepState = 'pending' | 'active' | 'done';

interface Step {
  id: string;
  label: string;
  state: StepState;
}

function mapStatusToSteps(status: SubmissionStatus): Step[] {
  const steps: Step[] = [
    { id: 'upload', label: 'Uploading audio', state: 'pending' },
    { id: 'transcribe', label: 'Transcribing speech', state: 'pending' },
    { id: 'evaluate', label: 'Evaluating your response', state: 'pending' },
  ];

  if (status === 'queued') {
    steps[0].state = 'active';
  } else if (status === 'transcribing') {
    steps[0].state = 'done';
    steps[1].state = 'active';
  } else if (status === 'evaluating') {
    steps[0].state = 'done';
    steps[1].state = 'done';
    steps[2].state = 'active';
  } else if (status === 'done') {
    steps.forEach((s) => (s.state = 'done'));
  }

  return steps;
}

export default function ProcessingScreen({ submissionId, onDone, onRetry }: Props) {
  const [currentStatus, setCurrentStatus] = useState<SubmissionStatus>('queued');
  const [hasFailed, setHasFailed] = useState(false);
  const [pollingError, setPollingError] = useState<string | null>(null);

  const handleStatusChange = useCallback(
    (status: SubmissionStatus) => {
      setCurrentStatus(status);
      if (status === 'failed') {
        setHasFailed(true);
      } else if (status === 'done') {
        // Small delay so user sees "done" state before transitioning
        setTimeout(onDone, 600);
      }
    },
    [onDone]
  );

  const handlePollingError = useCallback((err: Error) => {
    console.error('[FluentFeed] polling error:', err);
    setPollingError('Something went wrong while evaluating your response.');
    setHasFailed(true);
  }, []);

  usePolling({
    submissionId,
    onStatusChange: handleStatusChange,
    onError: handlePollingError,
    enabled: !hasFailed,
  });

  const steps = mapStatusToSteps(currentStatus);

  // ── Failure state ──────────────────────────────────────────────────────────
  if (hasFailed) {
    return (
      <div className="flex flex-col items-center gap-6 animate-fade-slide-in">
        <div className="bg-surface border border-border-subtle rounded-card p-10 w-full text-center shadow-[0_1px_4px_rgba(30,42,36,0.06)] max-w-md mx-auto">
          <div className="w-12 h-12 rounded-full bg-[#fdf5ef] flex items-center justify-center mx-auto mb-4">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <circle cx="12" cy="12" r="10" stroke="#C97B4A" strokeWidth="1.8" />
              <path d="M12 8v5M12 15.5v.5" stroke="#C97B4A" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </div>
          <h2 className="font-display font-semibold text-xl text-ink-primary mb-2">
            Something went wrong
          </h2>
          <p className="text-sm text-ink-secondary font-body leading-relaxed mb-6">
            {pollingError ??
              'Something went wrong while evaluating your response. Your audio was not lost — please try again.'}
          </p>
          <button
            onClick={onRetry}
            className="px-6 py-3 rounded-card bg-brand-primary hover:bg-brand-hover text-white font-body font-medium text-sm transition-colors duration-200"
          >
            Try again
          </button>
        </div>
      </div>
    );
  }

  // ── Processing state ───────────────────────────────────────────────────────
  return (
    <div className="flex flex-col items-center gap-8 animate-fade-slide-in">
      <div className="text-center">
        <h2 className="font-display font-semibold text-2xl text-ink-primary">Analysing your response</h2>
        <p className="text-sm text-ink-secondary font-body mt-2">
          This usually takes 15–30 seconds.
        </p>
      </div>

      <div
        className="bg-surface border border-border-subtle rounded-card p-8 w-full max-w-md mx-auto shadow-[0_1px_4px_rgba(30,42,36,0.06)]"
        aria-live="polite"
        aria-label="Processing status"
      >
        <ol className="flex flex-col gap-6">
          {steps.map((step, i) => (
            <li key={step.id} className="flex items-center gap-4">
              {/* Step indicator */}
              <div className="flex-shrink-0 w-8 h-8 flex items-center justify-center">
                {step.state === 'done' && (
                  <span
                    className="w-8 h-8 rounded-full bg-accent-positive/10 flex items-center justify-center"
                    aria-label="Complete"
                  >
                    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                      <path d="M3 8l4 4 6-6" stroke="#4F8A6D" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </span>
                )}
                {step.state === 'active' && (
                  <span
                    className="w-3 h-3 rounded-full bg-brand-primary animate-pulse-ring"
                    aria-label="In progress"
                  />
                )}
                {step.state === 'pending' && (
                  <span
                    className="w-3 h-3 rounded-full bg-border-subtle"
                    aria-label="Waiting"
                  />
                )}
              </div>

              {/* Step label */}
              <span
                className={[
                  'font-body text-sm',
                  step.state === 'done'
                    ? 'text-accent-positive font-medium'
                    : step.state === 'active'
                    ? 'text-ink-primary font-medium'
                    : 'text-ink-secondary',
                ].join(' ')}
              >
                {step.label}
              </span>

              {/* Step number for accessibility */}
              <span className="sr-only">Step {i + 1} of {steps.length}</span>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}
