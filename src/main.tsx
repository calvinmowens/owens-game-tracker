import { ConvexProvider, ConvexReactClient } from "convex/react";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App";
import { ConvexDataProvider } from "./data/ConvexDataProvider";
import { LocalDataProvider } from "./data/DataProvider";
import "./index.css";

const convexUrl = import.meta.env.VITE_CONVEX_URL;
const convex = convexUrl ? new ConvexReactClient(convexUrl) : null;

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <BrowserRouter>
      {convex ? (
        <ConvexProvider client={convex}>
          <ConvexDataProvider>
            <App />
          </ConvexDataProvider>
        </ConvexProvider>
      ) : (
        <LocalDataProvider>
          <App />
        </LocalDataProvider>
      )}
    </BrowserRouter>
  </StrictMode>,
);
