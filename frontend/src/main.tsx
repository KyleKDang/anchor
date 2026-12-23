import * as Sentry from "@sentry/react";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router";

import { App } from "./App";
import { AuthProvider } from "./auth";
import "./styles.css";

// Error reporting: a no-op unless the build baked in a DSN (production only).
if (import.meta.env.VITE_SENTRY_DSN) {
  Sentry.init({ dsn: import.meta.env.VITE_SENTRY_DSN });
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    {/* A navigation renders with the press that made it. The router's default defers it, which
        leaves the screen behind the URL for a moment: long enough for a second key to act on
        a state that has gone. Nothing here suspends, which is what deferring is for. */}
    <BrowserRouter useTransitions={false}>
      <AuthProvider>
        <App />
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>,
);
