import { Component, type ErrorInfo, type ReactNode } from 'react';
import { RotateCcw } from 'lucide-react';

interface Props {
  children: ReactNode;
  fallback: ReactNode;
  label?: string;
}

interface State {
  hasError: boolean;
}

export class WebGLErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(_error: Error, _info: ErrorInfo) {
    // Gracefully degrade to poster fallback without crashing the page.
  }

  handleRetry = () => {
    this.setState({ hasError: false });
  };

  render() {
    if (this.state.hasError) {
      return (
        <div
          className="relative h-full w-full overflow-hidden"
          role="region"
          aria-label={this.props.label ?? 'Static tile surface preview'}
        >
          {this.props.fallback}
          <button
            type="button"
            onClick={this.handleRetry}
            className="absolute right-3 bottom-3 inline-flex min-h-[44px] items-center gap-2 rounded-full border border-champagne/40 bg-obsidian/85 px-4 py-2 text-xs font-medium text-chalk backdrop-blur-md transition hover:border-champagne hover:bg-obsidian"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Retry 3D View
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}
