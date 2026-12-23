import { Component, type ErrorInfo, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

class AppErrorBoundary extends Component<{ children: ReactNode }, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'Unexpected loading issue.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('EggBazaar runtime error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#ffe0f0] text-[#790033] flex items-center justify-center p-6">
          <div className="w-full max-w-sm rounded-3xl bg-white border-4 border-white shadow-xl p-6 text-center space-y-4">
            <h1 className="text-2xl font-extrabold">EggBazaar</h1>
            <p className="text-sm font-semibold text-[#650032]">
              Something interrupted loading. Please refresh to open the app cleanly.
            </p>
            <p className="text-xs font-mono text-[#790033]/70 break-words">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="w-full py-3 rounded-full bg-[#a8f000] text-[#131f00] font-bold shadow-md"
            >
              Reload App
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

createRoot(document.getElementById('root')!).render(
  <AppErrorBoundary>
    <App />
  </AppErrorBoundary>
);
