import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App";
import { LocalDataProvider } from "./data/DataProvider";
import "./index.css";

/**
 * Without VITE_CONVEX_URL we run on localStorage so the UI is usable offline.
 * After `npx convex dev`, set VITE_CONVEX_URL and wrap with ConvexProvider
 * (see docs/how-it-works.md).
 */
createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <BrowserRouter>
      <LocalDataProvider>
        <App />
      </LocalDataProvider>
    </BrowserRouter>
  </StrictMode>,
);
