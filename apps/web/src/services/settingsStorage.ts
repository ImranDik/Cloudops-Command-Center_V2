import type { AppearanceSettings } from "../types/settings";
import { defaultAppearanceSettings } from "../config/defaultSettings";

const STORAGE_KEY = "cloudops_appearance_settings";

export function getAppearanceSettings(): AppearanceSettings {
  const savedSettings = localStorage.getItem(STORAGE_KEY);

  if (!savedSettings) {
    return defaultAppearanceSettings;
  }

  try {
    return {
      ...defaultAppearanceSettings,
      ...JSON.parse(savedSettings),
    };
  } catch {
    return defaultAppearanceSettings;
  }
}

export function saveAppearanceSettings(
  settings: AppearanceSettings,
): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
}

export function resetAppearanceSettings(): AppearanceSettings {
  localStorage.removeItem(STORAGE_KEY);
  return defaultAppearanceSettings;
}