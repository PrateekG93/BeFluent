import type { FluencyMetrics } from '../../types';

interface Props {
  metrics: FluencyMetrics;
}

interface ChipProps {
  icon: React.ReactNode;
  value: string;
  label: string;
}

function StatChip({ icon, value, label }: ChipProps) {
  return (
    <div
      className="flex items-center gap-2.5 bg-canvas border border-border-subtle rounded-card-sm px-4 py-3"
      aria-label={`${label}: ${value}`}
    >
      <span className="text-ink-secondary" aria-hidden="true">{icon}</span>
      <div>
        <span className="font-mono font-medium text-base text-ink-primary block">{value}</span>
        <span className="font-body text-xs text-ink-secondary">{label}</span>
      </div>
    </div>
  );
}

export default function FluencySnapshot({ metrics }: Props) {
  const { words_per_minute, filler_word_count, filler_words } = metrics;

  return (
    <div>
      <h3 className="font-body font-medium text-xs text-ink-secondary uppercase tracking-wider mb-3">
        Fluency Snapshot
      </h3>
      <div className="flex flex-wrap gap-3">
        <StatChip
          icon={
            <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true">
              <circle cx="9" cy="9" r="7.5" stroke="#5C6B63" strokeWidth="1.4" />
              <path d="M9 5v4l2.5 2.5" stroke="#5C6B63" strokeWidth="1.4" strokeLinecap="round" />
            </svg>
          }
          value={`${words_per_minute} wpm`}
          label="Speaking pace"
        />
        <StatChip
          icon={
            <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true">
              <path
                d="M3 6h12M3 9h8M3 12h5"
                stroke="#5C6B63"
                strokeWidth="1.4"
                strokeLinecap="round"
              />
            </svg>
          }
          value={`${filler_word_count} filler${filler_word_count !== 1 ? 's' : ''}`}
          label={filler_words.length ? filler_words.slice(0, 3).join(', ') : 'None detected'}
        />
      </div>
    </div>
  );
}
