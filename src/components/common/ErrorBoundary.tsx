import { AlertOctagon } from 'lucide-react';
import { Component, ErrorInfo, ReactNode } from 'react';
import { uk } from '../../i18n/uk';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  public state: ErrorBoundaryState = { hasError: false };

  public static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  public componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('ElectroPlan 3D ErrorBoundary:', error, info);
  }

  public render(): ReactNode {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen flex-col items-center justify-center bg-slate-950 p-6 text-center text-slate-100">
          <AlertOctagon className="mb-4 h-12 w-12 text-red-400" />
          <h1 className="text-lg font-bold">{uk.errorBoundary.title}</h1>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-4 rounded-lg bg-amber-500 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-amber-400"
          >
            {uk.errorBoundary.resetBtn}
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}
