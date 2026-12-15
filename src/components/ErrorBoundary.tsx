import { Component, ErrorInfo, ReactNode } from "react";

interface Props {
  children: ReactNode;
}

// Catches a crash in any screen so the user sees a message and a way out instead of a blank page.
export class ErrorBoundary extends Component<Props, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("Unhandled UI error", error, info.componentStack);
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4 p-6 text-center bg-background">
        <h1 className="text-2xl font-bold">Something went wrong</h1>
        <p className="text-muted-foreground max-w-md">
          The page hit an unexpected problem. Reloading usually fixes it. If it keeps happening, please tell your campus admin.
        </p>
        <button
          className="px-4 py-2 rounded-md bg-primary text-primary-foreground"
          onClick={() => window.location.assign("/")}
        >
          Back to home
        </button>
      </div>
    );
  }
}
