import type { AppearanceSettings } from "../types/settings";

export function applyAppearanceSettings(settings: AppearanceSettings): void {
  const root = document.documentElement;
  const systemDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
  const resolvedTheme = settings.theme === "system" ? (systemDark ? "dark" : "light") : settings.theme;

  root.style.setProperty("--app-accent", settings.accentColor);
  root.style.setProperty("--app-header", settings.headerColor);
  root.style.setProperty("--app-sidebar", settings.sidebarColor);
  root.style.setProperty("--app-background", settings.backgroundColor);
  root.style.setProperty("--app-surface", settings.surfaceColor);
  root.style.setProperty("--app-text", settings.textColor);
  root.style.setProperty("--app-heading", settings.headingColor);
  root.style.setProperty("--app-font-family", settings.fontFamily);
  root.style.setProperty("--app-font-size", `${settings.fontSize}px`);
  root.style.setProperty(
    "--app-spacing",
    { compact: "10px", comfortable: "16px", spacious: "24px" }[settings.layoutDensity],
  );
  root.style.setProperty("--app-radius", settings.roundedCorners ? "14px" : "2px");

  root.dataset.theme = resolvedTheme;
  root.dataset.highContrast = String(settings.highContrast);
  root.dataset.reducedMotion = String(settings.reducedMotion);
  root.dataset.sidebarCollapsed = String(settings.sidebarCollapsed);
}
