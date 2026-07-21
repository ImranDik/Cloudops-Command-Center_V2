import type { AppearanceSettings } from "../types/settings";

export function applyAppearanceSettings(
  settings: AppearanceSettings,
): void {
  const root = document.documentElement;

  root.style.setProperty("--app-accent", settings.accentColor);
  root.style.setProperty("--app-header", settings.headerColor);
  root.style.setProperty("--app-sidebar", settings.sidebarColor);
  root.style.setProperty("--app-background", settings.backgroundColor);
  root.style.setProperty("--app-text", settings.textColor);
  root.style.setProperty("--app-heading", settings.headingColor);
  root.style.setProperty("--app-font-family", settings.fontFamily);
  root.style.setProperty("--app-font-size", `${settings.fontSize}px`);

  const spacingMap: Record<
    AppearanceSettings["layoutDensity"],
    string
  > = {
    compact: "10px",
    comfortable: "16px",
    spacious: "24px",
  };

  root.style.setProperty(
    "--app-spacing",
    spacingMap[settings.layoutDensity],
  );

  root.dataset.theme = settings.theme;
  root.dataset.highContrast = String(settings.highContrast);
  root.dataset.reducedMotion = String(settings.reducedMotion);
  root.dataset.sidebarCollapsed = String(
    settings.sidebarCollapsed,
  );
}