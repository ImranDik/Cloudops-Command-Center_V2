import { Component, type ErrorInfo, type ReactNode } from "react";
import { clearStoredSession } from "../services/portableSession";

interface AppErrorBoundaryProps {
  children: ReactNode;
}

interface AppErrorBoundaryState {
  error: Error | null;
}

export default class AppErrorBoundary extends Component<
  AppErrorBoundaryProps,
  AppErrorBoundaryState
> {
  state: AppErrorBoundaryState = { error: null };

  static getDerivedStateFromError(error: Error): AppErrorBoundaryState {
    return { error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error("CloudOps interface error", error, errorInfo);
  }

  private returnToLogin = () => {
    clearStoredSession();
    window.location.replace("/login");
  };

  render() {
    if (!this.state.error) {
      return this.props.children;
    }

    return (
      <main
        style={{
          minHeight: "100vh",
          display: "grid",
          placeItems: "center",
          padding: "32px",
          background: "#11131a",
          color: "#f8fafc",
        }}
      >
        <section style={{ maxWidth: "560px", textAlign: "center" }}>
          <h1>CloudOps could not load this screen</h1>
          <p style={{ color: "#aab2c5" }}>
            Your session has been reset safely. Return to login and try again.
          </p>
          <button type="button" onClick={this.returnToLogin}>
            Return to login
          </button>
        </section>
      </main>
    );
  }
}
