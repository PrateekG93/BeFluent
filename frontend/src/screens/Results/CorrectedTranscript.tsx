import { useState } from 'react';

interface Props {
  correctedTranscript: string;
}

/**
 * Collapsible panel showing the corrected version of the transcript.
 * Collapsed by default — secondary to the highlighted error view.
 */
export default function CorrectedTranscript({ correctedTranscript }: Props) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className="border border-border-subtle rounded-card-sm overflow-hidden">
      <button
        type="button"
        onClick={() => setIsOpen((v) => !v)}
        aria-expanded={isOpen}
        aria-controls="corrected-transcript-panel"
        className="w-full flex items-center justify-between px-5 py-4 text-left font-body font-medium text-sm text-ink-primary hover:bg-canvas transition-colors duration-200"
      >
        Show corrected version
        <svg
          width="16"
          height="16"
          viewBox="0 0 16 16"
          fill="none"
          aria-hidden="true"
          className={`transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`}
        >
          <path d="M3 6l5 5 5-5" stroke="#5C6B63" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>

      {isOpen && (
        <div
          id="corrected-transcript-panel"
          className="px-5 pb-5 pt-1 border-t border-border-subtle"
        >
          <p className="font-body text-sm text-ink-secondary mb-3 italic">
            This is a corrected version of your transcript for reference.
          </p>
          <p className="font-body text-base text-ink-primary leading-8">
            {correctedTranscript}
          </p>
        </div>
      )}
    </div>
  );
}
