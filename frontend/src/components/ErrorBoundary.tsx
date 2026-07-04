import { Component } from 'react';
import type { ReactNode } from 'react';

interface Props {
  children: ReactNode;
  fallback?: (error: Error) => ReactNode;
}

interface State {
  error: Error | null;
}

export default class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: { componentStack: string }) {
    console.error('[FluentFeed] React render crash:', error);
    console.error('[FluentFeed] Component stack:', info.componentStack);
  }

  render() {
    if (this.state.error) {
      if (this.props.fallback) return this.props.fallback(this.state.error);
      return (
        <div className="bg-surface border border-border-subtle rounded-card p-8 text-center">
          <h2 className="font-display font-semibold text-xl text-ink-primary mb-2">
            Render error
          </h2>
          <pre className="text-xs text-left text-red-600 bg-red-50 rounded p-4 overflow-auto max-h-48 mt-2">
            {this.state.error.message}
            {'\n\n'}
            {this.state.error.stack}
          </pre>
          <button
            onClick={() => this.setState({ error: null })}
            className="mt-4 px-4 py-2 rounded bg-brand-primary text-white text-sm font-body"
          >
            Dismiss
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
