import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import "./portable-branding.css";
import App from "./App.tsx";
import AppErrorBoundary from "./components/AppErrorBoundary";
import { prepareStoredSession } from "./services/portableSession";
import { getAppearanceSettings } from "./services/settingsStorage";
import { applyAppearanceSettings } from "./utils/ApplySettings";

prepareStoredSession();
applyAppearanceSettings(getAppearanceSettings());

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <AppErrorBoundary>
      <App />
    </AppErrorBoundary>
  </StrictMode>,
);
