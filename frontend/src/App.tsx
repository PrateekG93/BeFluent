import { useState, useCallback } from 'react';
import type { AppScreen, SubmissionResult } from './types';
import TopicInputScreen from './screens/TopicInput';
import ProcessingScreen from './screens/Processing';
import ResultsScreen from './screens/Results';
import ScreenTransition from './components/ScreenTransition';
import ErrorBoundary from './components/ErrorBoundary';

// ─── Topics Pool ──────────────────────────────────────────────────────────────

const TOPICS = [
  'Describe a time you solved a difficult problem at work or school.',
  'Talk about a person who has had a significant influence on your life and explain why.',
  'Describe an experience where you had to adapt quickly to an unexpected change.',
  'What skill would you most like to learn in the future, and why?',
  'Describe a memorable journey or trip you have taken. What made it stand out?',
  'Talk about a time when you had to work as part of a team. What was your role?',
  'Describe a book, film, or piece of art that made a lasting impression on you.',
  'What do you think is the most important invention of the last 100 years? Explain your reasoning.',
];

function pickRandomTopic(excluding?: string): string {
  const pool = excluding ? TOPICS.filter((t) => t !== excluding) : TOPICS;
  return pool[Math.floor(Math.random() * pool.length)];
}

// ─── App ──────────────────────────────────────────────────────────────────────

export default function App() {
  const [screen, setScreen] = useState<AppScreen>('input');
  const [submissionId, setSubmissionId] = useState<string | null>(null);
  const [topic, setTopic] = useState<string>(() => pickRandomTopic());
  const [result, setResult] = useState<SubmissionResult | null>(null);

  const handleSubmissionCreated = useCallback((id: string) => {
    setSubmissionId(id);
    setScreen('processing');
  }, []);

  const handleProcessingDone = useCallback(() => {
    setScreen('results');
  }, []);

  const handleRetry = useCallback(() => {
    setSubmissionId(null);
    setResult(null);
    setScreen('input');
  }, []);

  const handleTryAnotherTopic = useCallback(() => {
    setResult(null);
    setSubmissionId(null);
    setTopic((prev) => pickRandomTopic(prev));
    setScreen('input');
  }, []);

  return (
    <div className="min-h-dvh bg-canvas flex flex-col items-center">
      {/* Header */}
      <header className="w-full bg-surface/80 backdrop-blur-md sticky top-0 z-10 border-b border-border-subtle">
        <div className="max-w-content mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <svg
              width="32"
              height="32"
              viewBox="0 0 32 32"
              fill="none"
              aria-hidden="true"
            >
              <rect width="32" height="32" rx="10" fill="#A1F069" />
              <path d="M10 22L16 10L22 22" stroke="#244D42" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M12 18H20" stroke="#244D42" strokeWidth="2.5" strokeLinecap="round" />
            </svg>
            <span className="font-display font-bold text-ink-primary text-xl tracking-tight">
              BeFluent
            </span>
          </div>
          <nav className="hidden sm:flex items-center gap-2">
            <button
              onClick={() => result && setScreen('results')}
              disabled={!result}
              className={`px-4 py-2 rounded-full text-sm font-medium transition-colors ${
                screen === 'results' || screen === 'processing'
                  ? 'bg-brand-primary text-white'
                  : 'text-ink-secondary hover:bg-black/5 disabled:opacity-50 disabled:cursor-not-allowed'
              }`}
            >
              Dashboard
            </button>
            <button
              onClick={() => {
                if (screen !== 'input') handleTryAnotherTopic();
              }}
              className={`px-4 py-2 rounded-full text-sm font-medium transition-colors ${
                screen === 'input'
                  ? 'bg-brand-primary text-white'
                  : 'text-ink-secondary hover:bg-black/5'
              }`}
            >
              Topics
            </button>
          </nav>
        </div>
      </header>

      {/* Main content */}
      <main className="w-full max-w-content mx-auto px-4 py-8 flex-1">
        <ScreenTransition screenKey={screen}>
          {screen === 'input' && (
            <TopicInputScreen
              topic={topic}
              onSubmissionCreated={handleSubmissionCreated}
            />
          )}
          {screen === 'processing' && (
            <ProcessingScreen
              submissionId={submissionId!}
              onDone={handleProcessingDone}
              onRetry={handleRetry}
            />
          )}
          {screen === 'results' && (
            <ErrorBoundary>
              <ResultsScreen
                submissionId={submissionId!}
                result={result}
                onResultLoaded={setResult}
                onTryAnotherTopic={handleTryAnotherTopic}
              />
            </ErrorBoundary>
          )}
        </ScreenTransition>
      </main>

      {/* Footer */}
      <footer className="w-full border-t border-border-subtle py-4">
        <p className="text-center text-xs text-ink-secondary font-body">
          BeFluent evaluates your spoken English. Results are AI-generated and intended as a guide, not a formal assessment.
        </p>
      </footer>
    </div>
  );
}
