import { useState, useCallback } from 'react';
import { createSubmission } from '../../api/api';
import { ApiError } from '../../types';
import RecordTab from './RecordTab';
import UploadTab from './UploadTab';
import AudioPlayback from './AudioPlayback';

type InputMode = 'record' | 'upload';

interface Props {
  topic: string;
  onSubmissionCreated: (submissionId: string) => void;
}

export default function TopicInputScreen({ topic, onSubmissionCreated }: Props) {
  const [mode, setMode] = useState<InputMode>('record');
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const handleAudioCaptured = useCallback((blob: Blob) => {
    setAudioBlob(blob);
    setSubmitError(null);
  }, []);

  const handleSubmit = useCallback(async () => {
    if (!audioBlob) return;
    setIsSubmitting(true);
    setSubmitError(null);
    try {
      const { submission_id } = await createSubmission(audioBlob, topic);
      onSubmissionCreated(submission_id);
    } catch (err) {
      if (err instanceof ApiError) {
        setSubmitError(`Something went wrong (${err.status}). Please try again.`);
      } else {
        setSubmitError('Could not reach the server. Please check your connection and try again.');
      }
      setIsSubmitting(false);
    }
  }, [audioBlob, topic, onSubmissionCreated]);

  const handleClearAudio = useCallback(() => {
    setAudioBlob(null);
    setSubmitError(null);
  }, []);

  const tabClass = (active: boolean) =>
    [
      'flex-1 py-2.5 text-sm font-medium font-body rounded-[10px] transition-colors duration-200',
      active
        ? 'bg-brand-primary text-white shadow-sm'
        : 'text-ink-secondary hover:text-ink-primary',
    ].join(' ');

  return (
    <div className="flex flex-col gap-8 animate-fade-slide-in">
      {/* Topic prompt */}
      <div className="text-center">
        <p className="text-xs font-body font-medium text-ink-secondary uppercase tracking-wider mb-3">
          Speaking Prompt
        </p>
        <h1 className="font-display font-semibold text-2xl sm:text-3xl text-ink-primary leading-snug max-w-[580px] mx-auto">
          {topic}
        </h1>
        <p className="mt-3 text-sm text-ink-secondary font-body">
          Speak naturally for 45–90 seconds. Aim for 100–200 words.
        </p>
      </div>

      {/* Input card */}
      <div className="bg-surface border border-border-subtle rounded-card p-6 shadow-[0_1px_4px_rgba(30,42,36,0.06)]">
        {/* Tab switcher */}
        <div className="flex gap-1 p-1 bg-canvas rounded-card-sm mb-6" role="tablist" aria-label="Input method">
          <button
            role="tab"
            id="tab-record"
            aria-selected={mode === 'record'}
            aria-controls="panel-record"
            onClick={() => { setMode('record'); handleClearAudio(); }}
            className={tabClass(mode === 'record')}
          >
            Record
          </button>
          <button
            role="tab"
            id="tab-upload"
            aria-selected={mode === 'upload'}
            aria-controls="panel-upload"
            onClick={() => { setMode('upload'); handleClearAudio(); }}
            className={tabClass(mode === 'upload')}
          >
            Upload
          </button>
        </div>

        {/* Tab panels */}
        <div
          id="panel-record"
          role="tabpanel"
          aria-labelledby="tab-record"
          hidden={mode !== 'record'}
        >
          {mode === 'record' && !audioBlob && (
            <RecordTab onAudioCaptured={handleAudioCaptured} />
          )}
        </div>
        <div
          id="panel-upload"
          role="tabpanel"
          aria-labelledby="tab-upload"
          hidden={mode !== 'upload'}
        >
          {mode === 'upload' && !audioBlob && (
            <UploadTab onAudioCaptured={handleAudioCaptured} />
          )}
        </div>

        {/* Audio preview (shown after capture, regardless of mode) */}
        {audioBlob && (
          <div className="flex flex-col gap-4">
            <AudioPlayback blob={audioBlob} />
            <button
              onClick={handleClearAudio}
              className="text-xs text-ink-secondary hover:text-accent-correction font-body underline self-start transition-colors duration-200"
            >
              {mode === 'record' ? 'Re-record' : 'Choose a different file'}
            </button>
          </div>
        )}
      </div>

      {/* Submit error */}
      {submitError && (
        <div role="alert" className="text-sm text-accent-correction bg-[#fdf5ef] border border-[#e8c9b0] rounded-card-sm px-4 py-3 font-body">
          {submitError}
        </div>
      )}

      {/* Submit button */}
      <button
        onClick={handleSubmit}
        disabled={!audioBlob || isSubmitting}
        aria-disabled={!audioBlob || isSubmitting}
        className={[
          'w-full py-4 rounded-card font-body font-medium text-base transition-all duration-200',
          audioBlob && !isSubmitting
            ? 'bg-brand-primary hover:bg-brand-hover text-white shadow-sm'
            : 'bg-border-subtle text-ink-secondary cursor-not-allowed',
        ].join(' ')}
      >
        {isSubmitting ? (
          <span className="flex items-center justify-center gap-2">
            <svg
              className="animate-spin w-4 h-4"
              viewBox="0 0 24 24"
              fill="none"
              aria-hidden="true"
            >
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
            </svg>
            Uploading…
          </span>
        ) : (
          'Get my feedback'
        )}
      </button>

      {!audioBlob && (
        <p className="text-center text-xs text-ink-secondary font-body -mt-4">
          Record or upload audio to enable this button.
        </p>
      )}
    </div>
  );
}
