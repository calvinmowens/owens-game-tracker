import { ConvexProvider, ConvexReactClient } from "convex/react";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App";
import { ErrorBoundary } from "./components/ErrorBoundary";
import { PasswordGate } from "./components/PasswordGate";
import { StatusPage } from "./components/StatusPage";
import { ConvexDataProvider } from "./data/ConvexDataProvider";
import { LocalDataProvider } from "./data/DataProvider";
import { resolveConvexUrl } from "./lib/convexUrl";
import "./index.css";

/**
 * Older iOS Safari exposes non-standard gesture* events. Preventing the
 * default on gesturestart can block pinch-zoom when the browser ignores
 * user-scalable=no. No-op elsewhere; does not affect single-finger chart taps.
 */
document.addEventListener(
  "gesturestart",
  (event) => {
    event.preventDefault();
  },
  { passive: false, capture: true },
);

const convexUrlResult = resolveConvexUrl();
const convexClient =
  convexUrlResult.ok && convexUrlResult.url
    ? new ConvexReactClient(convexUrlResult.url)
    : null;

function Root() {
  if (!convexUrlResult.ok) {
    return (
      <StatusPage title="Config error" tone="error">
        <p>
          <strong>VITE_CONVEX_URL</strong> is set but invalid:{" "}
          <code>{convexUrlResult.raw}</code>
        </p>
        <p>{convexUrlResult.reason}</p>
        <p>
          In Vercel → Settings → Environment Variables, set the{" "}
          <em>value</em> to your production deployment URL, e.g.{" "}
          <code>https://flippant-sturgeon-846.convex.cloud</code>, enable it for
          Production, then <strong>redeploy</strong> (Vite inlines this at build
          time).
        </p>
      </StatusPage>
    );
  }

  if (convexClient) {
    return (
      <ConvexProvider client={convexClient}>
        <ConvexDataProvider>
          <App />
        </ConvexDataProvider>
      </ConvexProvider>
    );
  }

  return (
    <LocalDataProvider>
      <App />
    </LocalDataProvider>
  );
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ErrorBoundary>
      <PasswordGate>
        <BrowserRouter>
          <Root />
        </BrowserRouter>
      </PasswordGate>
    </ErrorBoundary>
  </StrictMode>,
);
