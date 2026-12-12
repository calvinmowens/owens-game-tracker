import { Component, type ErrorInfo, type ReactNode } from "react";

type Props = { children: ReactNode };
type State = { error: Error | null };

/**
 * Last-resort UI so a render/runtime throw never leaves a blank #root.
 */
export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("App crashed:", error, info.componentStack);
  }

  render() {
    if (!this.state.error) return this.props.children;

    return (
      <div className="page status-page">
        <header className="page-header">
          <div>
            <p className="eyebrow">Owens Game Tracker</p>
            <h1>Something went wrong</h1>
          </div>
        </header>
        <p className="banner banner--error">
          {this.state.error.message || "Unexpected error"}
        </p>
        <p className="lede">
          Try refreshing. If this is production, confirm{" "}
          <code>VITE_CONVEX_URL</code> in Vercel is a full{" "}
          <code>https://….convex.cloud</code> URL and redeploy after changing
          it.
        </p>
        <button
          type="button"
          className="btn-primary"
          onClick={() => window.location.reload()}
        >
          Reload
        </button>
      </div>
    );
  }
}
