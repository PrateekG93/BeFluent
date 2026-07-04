import { useEffect, useCallback } from 'react';
import { getResult } from '../../api/api';
import type { SubmissionResult } from '../../types';
import { ApiError } from '../../types';
import LoadingSkeleton from '../../components/LoadingSkeleton';
import ConfidenceRing from './ConfidenceRing';
import ScoreBars from './ScoreBars';
import FluencySnapshot from './FluencySnapshot';
import TranscriptPanel from './TranscriptPanel';
import CorrectedTranscript from './CorrectedTranscript';
import { useState } from 'react';

interface Props {
  submissionId: string;
  result: SubmissionResult | null;
  onResultLoaded: (result: SubmissionResult) => void;
  onTryAnotherTopic: () => void;
}

function ResultsSkeleton() {
  return (
    <div className="flex flex-col gap-8 animate-fade-slide-in" aria-busy="true" aria-label="Loading results">
      {/* Ring skeleton */}
      <div className="flex flex-col items-center gap-3">
        <div className="w-[200px] h-[200px] rounded-full skeleton" />
        <LoadingSkeleton width="160px" height="20px" />
      </div>
      {/* Bars */}
      <div className="bg-surface border border-border-subtle rounded-card p-6 flex flex-col gap-4">
        {[80, 60, 70].map((w, i) => (
          <div key={i} className="flex items-center gap-4">
            <LoadingSkeleton width="96px" height="14px" />
            <LoadingSkeleton width={`${w}%`} height="10px" className="flex-1" />
            <LoadingSkeleton width="28px" height="14px" />
          </div>
        ))}
      </div>
      {/* Transcript */}
      <div className="bg-surface border border-border-subtle rounded-card p-6 flex flex-col gap-3">
        {[100, 90, 100, 75, 100, 60].map((w, i) => (
          <LoadingSkeleton key={i} width={`${w}%`} height="16px" />
        ))}
      </div>
    </div>
  );
}

export default function ResultsScreen({
  submissionId,
  result,
  onResultLoaded,
  onTryAnotherTopic,
}: Props) {
  const [loadError, setLoadError] = useState<string | null>(null);

  const fetchResult = useCallback(async () => {
    try {
      const data = await getResult(submissionId);
      console.log('[FluentFeed] result received:', data);
      onResultLoaded(data);
    } catch (err) {
      console.error('[FluentFeed] getResult failed:', err);
      if (err instanceof ApiError) {
        setLoadError(`Could not load your results (${err.status}). Please try again.`);
      } else {
        setLoadError('Could not load your results. Please check your connection and try again.');
      }
    }
  }, [submissionId, onResultLoaded]);

  useEffect(() => {
    if (!result) {
      fetchResult();
    }
  }, [result, fetchResult]);

  // Error loading results
  if (loadError) {
    return (
      <div className="flex flex-col items-center gap-6 animate-fade-slide-in">
        <div className="bg-surface border border-border-subtle rounded-card p-10 w-full text-center max-w-md mx-auto shadow-[0_1px_4px_rgba(30,42,36,0.06)]">
          <h2 className="font-display font-semibold text-xl text-ink-primary mb-2">
            Something went wrong
          </h2>
          <p className="text-sm text-ink-secondary font-body mb-6">{loadError}</p>
          <div className="flex gap-3 justify-center">
            <button
              onClick={fetchResult}
              className="px-5 py-2.5 rounded-card bg-brand-primary hover:bg-brand-hover text-white font-body font-medium text-sm transition-colors duration-200"
            >
              Retry
            </button>
            <button
              onClick={onTryAnotherTopic}
              className="px-5 py-2.5 rounded-card border border-border-subtle text-ink-secondary font-body font-medium text-sm hover:text-ink-primary hover:border-ink-secondary transition-colors duration-200"
            >
              Start over
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Loading skeleton
  if (!result) return <ResultsSkeleton />;

  // Full results
  return (
    <div className="flex flex-col gap-6 animate-fade-slide-in pb-8">
      {/* Dashboard Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        
        {/* Hero Card: Confidence Ring (Matches the vibrant "Revenue" card) */}
        <div className="md:col-span-1 bg-brand-vibrant rounded-card p-8 flex flex-col justify-between shadow-sm relative overflow-hidden">
          {/* Subtle background decoration */}
          <div className="absolute -top-10 -right-10 w-40 h-40 bg-white/20 rounded-full blur-2xl pointer-events-none" />
          
          <div className="relative z-10">
            <h3 className="font-display font-semibold text-lg text-brand-primary mb-6">
              Overall Score
            </h3>
            <div className="flex justify-center mb-4">
              <ConfidenceRing score={result.scores.overall} cefrBand={result.cefr_band} />
            </div>
            <div className="bg-white/40 backdrop-blur-sm rounded-full px-4 py-2 mt-4 inline-flex items-center gap-2">
              <span className="font-bold text-brand-primary text-sm">Target Met</span>
            </div>
          </div>
        </div>

        {/* Right Column: Score Bars & Topic */}
        <div className="md:col-span-2 flex flex-col gap-6">
          
          {/* Topic Info Header Card */}
          <div className="bg-surface border border-border-subtle rounded-card p-6 shadow-sm">
            <p className="text-xs font-body font-medium text-ink-secondary uppercase tracking-wider mb-2">
              Topic Addressed
            </p>
            <h2 className="font-display font-medium text-lg text-ink-primary leading-snug">
              {result.topic}
            </h2>
            <div className="mt-4 flex gap-4 font-mono text-xs text-ink-secondary bg-canvas rounded-lg px-4 py-3 w-fit">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-brand-dark" />
                <span>Duration: {Math.floor(result.duration_seconds / 60)}:{Math.round(result.duration_seconds % 60).toString().padStart(2, '0')}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-brand-vibrant" />
                <span>{result.word_count} words</span>
              </div>
            </div>
          </div>

          {/* Category Scores Card */}
          <div className="bg-surface border border-border-subtle rounded-card p-6 shadow-sm flex-1">
            <div className="flex justify-between items-center mb-6">
              <h3 className="font-display font-semibold text-lg text-ink-primary">
                Category Breakdowns
              </h3>
            </div>
            <ScoreBars scores={result.scores} />
          </div>
        </div>
      </div>

      {/* Fluency Snapshot */}
      <div className="bg-surface border border-border-subtle rounded-card p-6 shadow-sm overflow-hidden">
        <FluencySnapshot metrics={result.fluency_metrics} />
      </div>

      {/* Transcript */}
      <div className="bg-surface border border-border-subtle rounded-card p-8 shadow-sm">
        <TranscriptPanel
          transcript={result.transcript}
          errors={result.errors}
          suggestions={result.suggestions}
        />
      </div>

      {/* Corrected transcript toggle */}
      <CorrectedTranscript correctedTranscript={result.corrected_transcript} />

      {/* Suggestions */}
      {result.suggestions.length > 0 && (
        <div className="bg-surface border border-border-subtle rounded-card p-6 shadow-[0_1px_4px_rgba(30,42,36,0.06)]">
          <h3 className="font-body font-medium text-xs text-ink-secondary uppercase tracking-wider mb-4">
            Tips for Improvement
          </h3>
          <ul className="flex flex-col gap-4">
            {result.suggestions.map((s, i) => (
              <li key={i} className="flex gap-3">
                <div className="w-1.5 h-1.5 rounded-full bg-brand-primary flex-shrink-0 mt-2" aria-hidden="true" />
                <div>
                  <p className="font-body text-sm text-ink-primary leading-relaxed">{s.tip}</p>
                  {s.resource_url && (
                    <a
                      href={s.resource_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 mt-1 text-xs text-brand-primary hover:text-brand-hover font-body transition-colors"
                    >
                      Learn more
                      <svg width="10" height="10" viewBox="0 0 10 10" fill="none" aria-hidden="true">
                        <path d="M2 5h6M5 2l3 3-3 3" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    </a>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Try another topic */}
      <div className="pb-8">
        <button
          onClick={onTryAnotherTopic}
          className="w-full py-4 rounded-card border-2 border-brand-primary text-brand-primary hover:bg-brand-primary hover:text-white font-body font-medium text-base transition-all duration-200"
        >
          Try another topic
        </button>
      </div>
    </div>
  );
}
