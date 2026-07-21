import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App.tsx";
import { getAppearanceSettings } from "./services/settingsStorage";
import { applyAppearanceSettings } from "./utils/ApplySettings";

applyAppearanceSettings(getAppearanceSettings());

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
