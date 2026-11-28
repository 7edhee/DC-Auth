import { Component, type ErrorInfo, type ReactNode } from 'react';
import { getDirectoryPrefix } from '../utils/paths.ts';

interface PortalErrorBoundaryProps {
  children: ReactNode;
}

interface PortalErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class PortalErrorBoundary extends Component<
  PortalErrorBoundaryProps,
  PortalErrorBoundaryState
> {
  state: PortalErrorBoundaryState = {
    hasError: false,
    errorMessage: '',
  };

  static getDerivedStateFromError(error: Error): PortalErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error.message || 'An unexpected rendering error occurred.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('Portal render error:', error, info.componentStack);
  }

  private handleReload = () => {
    window.location.reload();
  };

  private handleResetOverview = () => {
    const prefix = getDirectoryPrefix();
    window.location.assign(`${prefix}/index.html`);
  };

  render(): ReactNode {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100 p-6">
        <div className="max-w-lg w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
          <div className="space-y-1">
            <p className="text-xs font-medium text-red-700 dark:text-red-400">
              tiagoverse Portal · Recovery Notice
            </p>
            <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
              Unable to render this view
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              A client-side error interrupted rendering. You can reload the page or return to the portal overview.
            </p>
          </div>

          <div className="p-3 rounded-md border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950">
            <code className="block text-xs font-mono text-slate-700 dark:text-slate-300 break-words">
              {this.state.errorMessage}
            </code>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              onClick={this.handleReload}
              className="px-4 py-2 text-xs font-semibold rounded-md bg-indigo-600 text-white hover:bg-indigo-700 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              Reload Page
            </button>
            <button
              type="button"
              onClick={this.handleResetOverview}
              className="px-4 py-2 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              Open Overview
            </button>
          </div>
        </div>
      </div>
    );
  }
}
