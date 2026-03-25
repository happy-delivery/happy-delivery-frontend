import { Component } from 'react';

// React Error Boundaries must be class components.
// Wrap major page components so a crash in one widget doesn't
// white-screen the entire application.
class ErrorBoundary extends Component {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error, info) {
    // Log the error for debugging; in future integrate with Sentry here.
    console.error('ErrorBoundary caught an error:', error, info.componentStack);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-background flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-medium p-8 max-w-md w-full text-center">
            <h2 className="text-xl font-semibold text-gray-800 mb-3">Something went wrong</h2>
            <p className="text-gray-500 mb-6 text-sm">
              An unexpected error occurred in this section. Please refresh the page to continue.
            </p>
            <button
              onClick={() => window.location.reload()}
              className="bg-primary text-white font-semibold px-6 py-3 rounded-xl hover:bg-primary-dark transition-colors"
            >
              Refresh Page
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export default ErrorBoundary;
