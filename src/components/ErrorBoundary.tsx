import { Component, type ErrorInfo, type ReactNode } from 'react';
import { RotateCcw } from 'lucide-react';
import { WrappedBrandMark } from './PositionBadge';

interface ErrorBoundaryProps {
  children: ReactNode;
  resetKey?: string | number | null;
  onReset?: () => void;
}

interface ErrorBoundaryState {
  error: Error | null;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { error: null };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Fantasy Wrapped render error:', error, info.componentStack);
  }

  componentDidUpdate(prevProps: ErrorBoundaryProps) {
    if (this.state.error && prevProps.resetKey !== this.props.resetKey) {
      this.setState({ error: null });
    }
  }

  private handleReset = () => {
    this.setState({ error: null });
    this.props.onReset?.();
  };

  render() {
    const { error } = this.state;
    if (!error) {
      return this.props.children;
    }

    const summary = error.message?.trim();

    return (
      <div className="flex min-h-[100dvh] w-full items-center justify-center bg-[#0B1221] p-4 text-[#F4F7FC]">
        <div
          role="alert"
          className="w-full max-w-md rounded-[24px] border-2 border-[#26395E] bg-[#141F35] p-6 shadow-[4px_4px_0_#040812] sm:p-7"
        >
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border-2 border-[#0B1221] bg-[#00CEB8] text-[#0B1221]">
              <WrappedBrandMark className="h-4 w-4" />
            </span>
            <span className="font-mono-stat text-[10.5px] font-bold uppercase tracking-[0.14em] text-[#8FA5CA]">
              FANTASY WRAPPED
            </span>
          </div>

          <h1 className="font-display-wide mt-5 text-2xl text-white sm:text-[26px]">
            Something went wrong rendering this league.
          </h1>
          <p className="mt-2.5 text-sm font-medium leading-relaxed text-[#B5C6E0]">
            A view hit an unexpected render error. Return to the league search to load another league.
          </p>

          {summary && (
            <div className="mt-4 break-words rounded-xl border border-[#26395E] bg-[#0B1221] px-3.5 py-2.5 font-mono-stat text-xs text-[#8FA5CA]">
              {summary}
            </div>
          )}

          <button
            type="button"
            onClick={this.handleReset}
            className="mt-6 flex h-12 w-full items-center justify-center gap-2 rounded-full border-2 border-[#0B1221] bg-[#00CEB8] px-6 font-display text-sm font-black uppercase tracking-tight text-[#0B1221] transition hover:brightness-105 active:scale-[0.985]"
            style={{ boxShadow: '3px 3px 0 #040812' }}
          >
            <RotateCcw className="h-4 w-4" />
            Try another league
          </button>
        </div>
      </div>
    );
  }
}
