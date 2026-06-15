import * as React from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App.jsx";
import "./styles.css";

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  render() {
    if (this.state.error) {
      return (
        <main style={{ fontFamily: "Arial, sans-serif", padding: 24 }}>
          <h1>Event Management System</h1>
          <p>The app hit a browser error while starting.</p>
          <pre style={{ background: "#f1f1f1", overflow: "auto", padding: 12 }}>
            {this.state.error.message}
          </pre>
        </main>
      );
    }

    return this.props.children;
  }
}

try {
  createRoot(document.getElementById("root")).render(
    <React.StrictMode>
      <ErrorBoundary>
        <App />
      </ErrorBoundary>
    </React.StrictMode>
  );
} catch (error) {
  document.getElementById("root").innerHTML = `
    <main style="font-family: Arial, sans-serif; padding: 24px;">
      <h1>Event Management System</h1>
      <p>The app could not start.</p>
      <pre style="background: #f1f1f1; overflow: auto; padding: 12px;">${error.message}</pre>
    </main>
  `;
}
