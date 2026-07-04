import { useEffect, useRef } from 'react';
import { useReducedMotion } from '../../hooks/useReducedMotion';

interface Props {
  score: number; // 0–10
  cefrBand: string;
}

const SIZE = 200;
const STROKE = 14;
const RADIUS = (SIZE - STROKE) / 2;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

const CEFR_DESCRIPTIONS: Record<string, string> = {
  A1: 'Beginner',
  A2: 'Elementary',
  B1: 'Intermediate',
  B2: 'Upper Intermediate',
  C1: 'Advanced',
  C2: 'Proficient',
};

function cefrLabel(band: string) {
  // Backend may return "B2 — Upper Intermediate" already — split and use as-is,
  // or just look up the short code in the local map.
  if (band.includes('—') || band.includes('-')) return band;
  return CEFR_DESCRIPTIONS[band] ?? band;
}

/**
 * SVG circular confidence ring.
 * Animates stroke from 0 to the score proportion on mount.
 * Uses a linear gradient from --brand-primary → --accent-positive.
 */
export default function ConfidenceRing({ score, cefrBand }: Props) {
  const prefersReduced = useReducedMotion();
  const circleRef = useRef<SVGCircleElement>(null);

  const proportion = Math.min(Math.max(score / 10, 0), 1);
  const targetOffset = CIRCUMFERENCE * (1 - proportion);

  useEffect(() => {
    const circle = circleRef.current;
    if (!circle) return;

    if (prefersReduced) {
      circle.style.strokeDashoffset = String(targetOffset);
      return;
    }

    // Start from empty
    circle.style.transition = 'none';
    circle.style.strokeDashoffset = String(CIRCUMFERENCE);

    // Animate to target on next frame
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        circle.style.transition = 'stroke-dashoffset 900ms cubic-bezier(0.4, 0, 0.2, 1)';
        circle.style.strokeDashoffset = String(targetOffset);
      });
    });
  }, [score, prefersReduced, targetOffset]);

  return (
    <div className="flex flex-col items-center gap-3">
      <div className="relative" style={{ width: SIZE, height: SIZE }}>
        <svg
          width={SIZE}
          height={SIZE}
          viewBox={`0 0 ${SIZE} ${SIZE}`}
          role="img"
          aria-label={`Overall score: ${score.toFixed(1)} out of 10`}
        >
          {/* Track circle (unfilled background) */}
          <circle
            cx={SIZE / 2}
            cy={SIZE / 2}
            r={RADIUS}
            fill="none"
            stroke="rgba(36,77,66,0.1)" // Dark teal with low opacity
            strokeWidth={STROKE}
          />

          {/* Progress circle */}
          <circle
            ref={circleRef}
            cx={SIZE / 2}
            cy={SIZE / 2}
            r={RADIUS}
            fill="none"
            stroke="#244D42" // Solid dark teal
            strokeWidth={STROKE}
            strokeLinecap="round"
            strokeDasharray={CIRCUMFERENCE}
            strokeDashoffset={CIRCUMFERENCE} // starts empty; JS animates to targetOffset
            transform={`rotate(-90 ${SIZE / 2} ${SIZE / 2})`}
          />
        </svg>

        {/* Centered score + label */}
        <div
          className="absolute inset-0 flex flex-col items-center justify-center"
          aria-hidden="true"
        >
          <span className="font-mono font-medium text-5xl text-brand-primary leading-none tracking-tighter">
            {score.toFixed(1)}
          </span>
          <span className="font-body text-xs text-brand-primary/70 mt-1 uppercase tracking-wider font-semibold">
            out of 10
          </span>
        </div>
      </div>

      {/* CEFR band */}
      <div className="text-center mt-2">
        {(() => {
          const parts = cefrBand.split(/\s*[—\-]\s*/);
          const code = parts[0].trim();
          const desc = parts[1]?.trim() ?? CEFR_DESCRIPTIONS[code] ?? '';
          return (
            <div className="flex items-center justify-center gap-2">
              <div className="bg-brand-primary text-white font-mono font-medium text-sm px-2 py-0.5 rounded">
                {code}
              </div>
              {desc && <span className="font-body text-sm text-brand-primary font-medium">{desc}</span>}
            </div>
          );
        })()}
      </div>

    </div>
  );
}
