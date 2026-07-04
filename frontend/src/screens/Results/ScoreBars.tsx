import { useEffect, useRef } from 'react';
import type { Scores } from '../../types';
import { useReducedMotion } from '../../hooks/useReducedMotion';

interface Props {
  scores: Scores;
}

const SCORE_BARS: { key: keyof Omit<Scores, 'overall'>; label: string }[] = [
  { key: 'grammar', label: 'Grammar' },
  { key: 'vocabulary', label: 'Vocabulary' },
  { key: 'fluency', label: 'Fluency' },
];

interface BarProps {
  label: string;
  score: number;
  animate: boolean;
}

function ScoreBar({ label, score, animate }: BarProps) {
  const fillRef = useRef<HTMLDivElement>(null);
  const proportion = Math.min(Math.max(score / 10, 0), 1);

  useEffect(() => {
    const el = fillRef.current;
    if (!el) return;

    if (!animate) {
      el.style.width = `${proportion * 100}%`;
      return;
    }

    el.style.transition = 'none';
    el.style.width = '0%';

    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        el.style.transition = 'width 600ms cubic-bezier(0.4, 0, 0.2, 1)';
        el.style.width = `${proportion * 100}%`;
      });
    });
  }, [score, proportion, animate]);

  return (
    <div className="flex items-center gap-4">
      {/* Label */}
      <span className="font-body text-sm text-ink-secondary w-24 flex-shrink-0">{label}</span>

      {/* Bar */}
      <div
        className="flex-1 h-2.5 bg-border-subtle rounded-full overflow-hidden"
        role="progressbar"
        aria-valuenow={score}
        aria-valuemin={0}
        aria-valuemax={10}
        aria-label={`${label}: ${score.toFixed(1)} out of 10`}
      >
        <div
          ref={fillRef}
          className="h-full rounded-full bg-brand-vibrant"
          style={{ width: '0%' }}
        />
      </div>

      {/* Numeric score */}
      <span className="font-mono font-medium text-sm text-ink-primary w-8 text-right flex-shrink-0">
        {score.toFixed(1)}
      </span>
    </div>
  );
}

export default function ScoreBars({ scores }: Props) {
  const prefersReduced = useReducedMotion();

  return (
    <div className="flex flex-col gap-4">
      {SCORE_BARS.map(({ key, label }) => (
        <ScoreBar
          key={key}
          label={label}
          score={scores[key]}
          animate={!prefersReduced}
        />
      ))}
    </div>
  );
}
