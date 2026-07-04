import { useEffect, useRef, useState } from 'react';
import type { GrammarError, Suggestion } from '../../types';

interface Props {
  error: GrammarError;
  suggestions: Suggestion[];
  onClose: () => void;
}

/**
 * Popover shown on hover/tap over an error-underlined word.
 * Shows: original → correction, explanation, and optional "Learn more" link
 * if the backend provided resource_url for this error's category.
 * Never fabricates a link.
 */
export default function ErrorPopover({ error, suggestions, onClose }: Props) {
  const popoverRef = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  // Animate in
  useEffect(() => {
    requestAnimationFrame(() => setVisible(true));

    // Close on Escape
    function handleKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }

    // Close on outside click
    function handleClick(e: MouseEvent) {
      if (popoverRef.current && !popoverRef.current.contains(e.target as Node)) {
        onClose();
      }
    }

    document.addEventListener('keydown', handleKey);
    document.addEventListener('mousedown', handleClick);
    return () => {
      document.removeEventListener('keydown', handleKey);
      document.removeEventListener('mousedown', handleClick);
    };
  }, [onClose]);

  // Find resource_url for this error's category from suggestions
  const matchingSuggestion = suggestions.find((s) => s.category === error.category);
  const resourceUrl = matchingSuggestion?.resource_url ?? null;

  return (
    <div
      ref={popoverRef}
      role="tooltip"
      className={[
        'absolute z-50 bg-surface border border-border-subtle rounded-card shadow-[0_8px_30px_rgba(30,42,36,0.12)] p-5 w-80 sm:w-96',
        'transition-all duration-200',
        visible ? 'opacity-100 translate-y-0' : 'opacity-0 -translate-y-2',
        // Position below the span; caller manages top/left via parent positioning
        'left-0 top-full mt-3',
      ].join(' ')}
      aria-live="polite"
    >
      {/* Close button */}
      <button
        onClick={onClose}
        aria-label="Close"
        className="absolute top-3 right-3 w-7 h-7 flex items-center justify-center rounded-full text-ink-secondary hover:text-ink-primary hover:bg-canvas transition-colors duration-150"
      >
        <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true">
          <path d="M1 1l10 10M11 1L1 11" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      </button>

      {/* Original → Correction Layout */}
      <div className="flex flex-col gap-3 mb-4 mt-1 pr-6">
        <div>
          <span className="font-body text-[10px] font-semibold tracking-wider text-ink-secondary uppercase block mb-1.5">Original</span>
          <div className="font-body text-sm text-accent-correction bg-[#c97b4a]/10 px-3 py-2.5 rounded-lg line-through decoration-accent-correction/50">
            {error.original}
          </div>
        </div>
        <div>
          <span className="font-body text-[10px] font-semibold tracking-wider text-brand-primary uppercase block mb-1.5">Correction</span>
          <div className="font-body text-sm font-medium text-brand-primary bg-brand-primary/10 px-3 py-2.5 rounded-lg">
            {error.correction}
          </div>
        </div>
      </div>

      {/* Divider */}
      <div className="h-px bg-border-subtle mb-4" />

      {/* Explanation */}
      <p className="font-body text-xs text-ink-secondary leading-relaxed mb-3">
        {error.explanation}
      </p>

      {/* Learn more link — only if backend provided resource_url */}
      {resourceUrl && (
        <a
          href={resourceUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 text-xs text-brand-primary hover:text-brand-hover font-body font-medium transition-colors duration-150"
        >
          Learn more
          <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true">
            <path d="M2 6h8M7 3l3 3-3 3" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </a>
      )}

      {/* Category tag */}
      <div className="mt-3">
        <span className="font-mono text-[10px] text-ink-secondary bg-canvas border border-border-subtle rounded px-1.5 py-0.5">
          {error.category.replace(/_/g, ' ')}
        </span>
      </div>
    </div>
  );
}
