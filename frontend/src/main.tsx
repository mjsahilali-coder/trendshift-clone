import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import {
  AppErrorBoundary,
  reloadOnceForChunkError,
} from "./components/AppErrorBoundary";
import { installGlobalErrorReporting } from "./services/errorReporting";
import "./index.css";

installGlobalErrorReporting();

// Vite fires this when a lazy chunk fails to load (e.g. a tab opened before a
// new deploy). Reload once so the browser fetches the current build; if the
// cooldown blocks the reload, let the original error reach the error boundary.
window.addEventListener("vite:preloadError", () => {
  if (reloadOnceForChunkError()) {
    window.location.reload();
  }
});

ReactDOM.createRoot(document.getElementById("root")!).render(
  <AppErrorBoundary>
    <App />
  </AppErrorBoundary>
);
