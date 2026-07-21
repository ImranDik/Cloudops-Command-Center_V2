import { defaultAppSettings } from "../config/defaultSettings";
import type { AppSettings, AppearanceSettings } from "../types/settings";

const STORAGE_KEY = "cloudops_app_settings";
const LEGACY_APPEARANCE_KEY = "cloudops_appearance_settings";

type StoredSettings = {
  [K in keyof AppSettings]?: Partial<AppSettings[K]>;
};

function mergeSettings(saved: StoredSettings): AppSettings {
  return {
    appearance: { ...defaultAppSettings.appearance, ...saved.appearance },
    account: { ...defaultAppSettings.account, ...saved.account },
    dashboard: { ...defaultAppSettings.dashboard, ...saved.dashboard },
    tickets: { ...defaultAppSettings.tickets, ...saved.tickets },
    notifications: { ...defaultAppSettings.notifications, ...saved.notifications },
    administration: { ...defaultAppSettings.administration, ...saved.administration },
  };
}

export function getAppSettings(): AppSettings {
  const savedSettings = localStorage.getItem(STORAGE_KEY);

  if (savedSettings) {
    try {
      return mergeSettings(JSON.parse(savedSettings) as StoredSettings);
    } catch {
      return structuredClone(defaultAppSettings);
    }
  }

  const legacyAppearance = localStorage.getItem(LEGACY_APPEARANCE_KEY);
  if (legacyAppearance) {
    try {
      return mergeSettings({
        appearance: JSON.parse(legacyAppearance) as Partial<AppearanceSettings>,
      });
    } catch {
      return structuredClone(defaultAppSettings);
    }
  }

  return structuredClone(defaultAppSettings);
}

export function saveAppSettings(settings: AppSettings): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  localStorage.removeItem(LEGACY_APPEARANCE_KEY);
  window.dispatchEvent(new CustomEvent("cloudops-settings-changed", { detail: settings }));
}

export function resetAppSettings(): AppSettings {
  localStorage.removeItem(STORAGE_KEY);
  localStorage.removeItem(LEGACY_APPEARANCE_KEY);
  const settings = structuredClone(defaultAppSettings);
  window.dispatchEvent(new CustomEvent("cloudops-settings-changed", { detail: settings }));
  return settings;
}

export function getAppearanceSettings(): AppearanceSettings {
  return getAppSettings().appearance;
}

export function saveAppearanceSettings(settings: AppearanceSettings): void {
  const appSettings = getAppSettings();
  saveAppSettings({ ...appSettings, appearance: settings });
}

export function resetAppearanceSettings(): AppearanceSettings {
  const appSettings = getAppSettings();
  const appearance = structuredClone(defaultAppSettings.appearance);
  saveAppSettings({ ...appSettings, appearance });
  return appearance;
}
