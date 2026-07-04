import { useCallback } from 'react';
import { useMediaRecorder } from '../../hooks/useMediaRecorder';
import Waveform from './Waveform';

interface Props {
  onAudioCaptured: (blob: Blob) => void;
}

function formatElapsed(secs: number): string {
  const m = Math.floor(secs / 60);
  const s = secs % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

export default function RecordTab({ onAudioCaptured }: Props) {
  const { state, blob, elapsed, analyserNode, start, stop, reset, error } =
    useMediaRecorder();

  const handleContinue = useCallback(() => {
    if (blob) onAudioCaptured(blob);
  }, [blob, onAudioCaptured]);

  const handleRerecord = useCallback(() => {
    reset();
  }, [reset]);

  const isIdle = state === 'idle';
  const isRecording = state === 'recording';
  const isStopped = state === 'stopped';

  const targetHint =
    elapsed < 45
      ? 'Aim for 45–90 seconds (about 100–200 words)'
      : elapsed <= 90
      ? 'Great length — stop when you\'re ready'
      : 'You\'re past 90 s — consider wrapping up';

  return (
    <div className="flex flex-col items-center gap-6 py-4">
      {/* Error */}
      {error && (
        <div
          role="alert"
          className="w-full text-sm text-accent-correction bg-[#fdf5ef] border border-[#e8c9b0] rounded-card-sm px-4 py-3"
        >
          {error}
        </div>
      )}

      {/* Waveform / idle illustration */}
      <div className="w-full">
        {isRecording ? (
          <Waveform analyserNode={analyserNode} isRecording={isRecording} />
        ) : (
          <div className="flex items-center justify-center h-14">
            <span className="text-sm text-ink-secondary font-body">
              {isIdle ? 'Press the mic to begin recording' : 'Recording stopped.'}
            </span>
          </div>
        )}
      </div>

      {/* Timer */}
      <div className="flex flex-col items-center gap-1">
        <span
          className="font-mono text-3xl font-medium text-ink-primary tabular-nums"
          aria-live="polite"
          aria-label={`Recording time: ${formatElapsed(elapsed)}`}
        >
          {formatElapsed(elapsed)}
        </span>
        {(isRecording || isStopped) && (
          <span className="text-xs text-ink-secondary font-body text-center max-w-[220px]">
            {targetHint}
          </span>
        )}
      </div>

      {/* Mic button */}
      {isIdle && (
        <button
          onClick={start}
          aria-label="Start recording"
          className="relative w-20 h-20 rounded-full bg-brand-primary hover:bg-brand-hover text-white flex items-center justify-center transition-colors duration-200 shadow-sm"
        >
          {/* Mic icon */}
          <svg width="32" height="32" viewBox="0 0 32 32" fill="none" aria-hidden="true">
            <rect x="11" y="4" width="10" height="16" rx="5" fill="white" />
            <path
              d="M7 16c0 4.97 4.03 9 9 9s9-4.03 9-9"
              stroke="white"
              strokeWidth="2"
              strokeLinecap="round"
            />
            <line x1="16" y1="25" x2="16" y2="29" stroke="white" strokeWidth="2" strokeLinecap="round" />
            <line x1="12" y1="29" x2="20" y2="29" stroke="white" strokeWidth="2" strokeLinecap="round" />
          </svg>
        </button>
      )}

      {/* Recording state: pulsing ring + Stop button */}
      {isRecording && (
        <div className="flex flex-col items-center gap-4">
          {/* Pulsing ring around indicator */}
          <div className="relative flex items-center justify-center">
            <div
              aria-hidden="true"
              className="absolute w-20 h-20 rounded-full border-2 border-brand-primary animate-pulse-ring opacity-40"
            />
            <div className="w-14 h-14 rounded-full bg-brand-primary/10 border-2 border-brand-primary flex items-center justify-center">
              <span className="w-3 h-3 rounded-full bg-brand-primary block" />
            </div>
          </div>
          <button
            onClick={stop}
            className="px-6 py-2.5 rounded-card-sm border-2 border-ink-primary text-ink-primary font-body font-medium text-sm hover:bg-ink-primary hover:text-surface transition-colors duration-200"
          >
            Stop recording
          </button>
        </div>
      )}

      {/* Stopped state: Re-record + Continue */}
      {isStopped && (
        <div className="flex gap-3">
          <button
            onClick={handleRerecord}
            className="px-5 py-2.5 rounded-card-sm border border-border-subtle text-ink-secondary font-body font-medium text-sm hover:border-ink-secondary hover:text-ink-primary transition-colors duration-200"
          >
            Re-record
          </button>
          <button
            onClick={handleContinue}
            className="px-5 py-2.5 rounded-card-sm bg-brand-primary hover:bg-brand-hover text-white font-body font-medium text-sm transition-colors duration-200"
          >
            Use this recording
          </button>
        </div>
      )}
    </div>
  );
}
