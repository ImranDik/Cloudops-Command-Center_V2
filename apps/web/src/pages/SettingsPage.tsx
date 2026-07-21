import { useEffect, useState } from "react";
import { applyAppearanceSettings } from "../utils/ApplySettings";
import {
  getAppearanceSettings,
  resetAppearanceSettings,
  saveAppearanceSettings,
} from "../services/settingsStorage";
import type { AppearanceSettings } from "../types/settings";
import "./SettingsPage.css";

export default function SettingsPage() {
  const [settings, setSettings] = useState<AppearanceSettings>(
    getAppearanceSettings(),
  );

  const [savedMessage, setSavedMessage] = useState("");

  useEffect(() => {
    applyAppearanceSettings(settings);
  }, [settings]);

  function updateSetting<K extends keyof AppearanceSettings>(
    key: K,
    value: AppearanceSettings[K],
  ) {
    setSettings((current) => ({
      ...current,
      [key]: value,
    }));

    setSavedMessage("");
  }

  function handleSave() {
    saveAppearanceSettings(settings);
    applyAppearanceSettings(settings);
    setSavedMessage("Settings saved successfully.");
  }

  function handleReset() {
    const resetSettings = resetAppearanceSettings();

    setSettings(resetSettings);
    applyAppearanceSettings(resetSettings);
    setSavedMessage("Settings reset to defaults.");
  }

  return (
    <div className="settings-page">
      <div className="settings-heading">
        <div>
          <h1>Settings</h1>
          <p>
            
            Customise the appearance and behaviour of the CloudOps Command
            Center.
          </p>
        </div>
      </div>

      <div className="settings-layout">
        <aside className="settings-sidebar">
          <button className="settings-nav-item active" type="button">
            Appearance
          </button>

          <button className="settings-nav-item" type="button" disabled>
            Account
            <span>Coming soon</span>
          </button>

          <button className="settings-nav-item" type="button" disabled>
            Dashboard
            <span>Coming soon</span>
          </button>

          <button className="settings-nav-item" type="button" disabled>
            Ticket Preferences
            <span>Coming soon</span>
          </button>

          <button className="settings-nav-item" type="button" disabled>
            Administration
            <span>Coming soon</span>
          </button>
        </aside>

        <main className="settings-content">
          <section className="settings-section">
            <div className="settings-section-heading">
              <h2>Appearance</h2>
              <p>Change colours, typography and layout preferences.</p>
            </div>

            <div className="settings-grid">
              <label className="settings-field">
                <span>Theme</span>

                <select
                  value={settings.theme}
                  onChange={(event) =>
                    updateSetting(
                      "theme",
                      event.target.value as AppearanceSettings["theme"],
                    )
                  }
                >
                  <option value="light">Light</option>
                  <option value="dark">Dark</option>
                  <option value="system">System</option>
                </select>
              </label>

              <label className="settings-field">
                <span>Font family</span>

                <select
                  value={settings.fontFamily}
                  onChange={(event) =>
                    updateSetting("fontFamily", event.target.value)
                  }
                >
                  <option value="Arial, sans-serif">Arial</option>
                  <option value="Inter, Arial, sans-serif">Inter</option>
                  <option value="Verdana, sans-serif">Verdana</option>
                  <option value="Georgia, serif">Georgia</option>
                  <option value="'Courier New', monospace">
                    Courier New
                  </option>
                  <option value="Tahoma, sans-serif">Tahoma</option>
                </select>
              </label>

              <label className="settings-field">
                <span>Layout density</span>

                <select
                  value={settings.layoutDensity}
                  onChange={(event) =>
                    updateSetting(
                      "layoutDensity",
                      event.target
                        .value as AppearanceSettings["layoutDensity"],
                    )
                  }
                >
                  <option value="compact">Compact</option>
                  <option value="comfortable">Comfortable</option>
                  <option value="spacious">Spacious</option>
                </select>
              </label>

              <label className="settings-field">
                <span>Font size: {settings.fontSize}px</span>

                <input
                  type="range"
                  min="12"
                  max="22"
                  step="1"
                  value={settings.fontSize}
                  onChange={(event) =>
                    updateSetting("fontSize", Number(event.target.value))
                  }
                />
              </label>
            </div>
          </section>

          <section className="settings-section">
            <div className="settings-section-heading">
              <h2>Colours</h2>
              <p>Select the colours used throughout the application.</p>
            </div>

            <div className="colour-grid">
              <ColourSetting
                label="Accent colour"
                value={settings.accentColor}
                onChange={(value) => updateSetting("accentColor", value)}
              />

              <ColourSetting
                label="Header colour"
                value={settings.headerColor}
                onChange={(value) => updateSetting("headerColor", value)}
              />

              <ColourSetting
                label="Sidebar colour"
                value={settings.sidebarColor}
                onChange={(value) => updateSetting("sidebarColor", value)}
              />

              <ColourSetting
                label="Background colour"
                value={settings.backgroundColor}
                onChange={(value) => updateSetting("backgroundColor", value)}
              />

              <ColourSetting
                label="Text colour"
                value={settings.textColor}
                onChange={(value) => updateSetting("textColor", value)}
              />

              <ColourSetting
                label="Heading colour"
                value={settings.headingColor}
                onChange={(value) => updateSetting("headingColor", value)}
              />
            </div>
          </section>

          <section className="settings-section">
            <div className="settings-section-heading">
              <h2>Accessibility and layout</h2>
              <p>Adjust motion, contrast and navigation behaviour.</p>
            </div>

            <div className="toggle-list">
              <ToggleSetting
                label="Collapse sidebar by default"
                description="Use a smaller navigation sidebar when the application opens."
                checked={settings.sidebarCollapsed}
                onChange={(checked) =>
                  updateSetting("sidebarCollapsed", checked)
                }
              />

              <ToggleSetting
                label="Reduce motion"
                description="Reduce animations and transition effects."
                checked={settings.reducedMotion}
                onChange={(checked) =>
                  updateSetting("reducedMotion", checked)
                }
              />

              <ToggleSetting
                label="High contrast"
                description="Increase contrast between interface elements."
                checked={settings.highContrast}
                onChange={(checked) =>
                  updateSetting("highContrast", checked)
                }
              />
            </div>
          </section>

          <section className="settings-section">
            <div className="settings-section-heading">
              <h2>Live preview</h2>
              <p>Preview your selected colours and typography.</p>
            </div>

            <div className="settings-preview">
              <div className="preview-header">
                <strong>CloudOps Command Center</strong>
                <button type="button">Create Ticket</button>
              </div>

              <div className="preview-body">
                <div className="preview-sidebar">
                  <span className="preview-sidebar-active">Dashboard</span>
                  <span>Deployments</span>
                  <span>Incidents / Tickets</span>
                  <span>Settings</span>
                </div>

                <div className="preview-content">
                  <h3>Dashboard Overview</h3>
                  <p>
                    This preview updates as you change your appearance
                    settings.
                  </p>

                  <div className="preview-cards">
                    <div className="preview-card">
                      <span>Open Tickets</span>
                      <strong>12</strong>
                    </div>

                    <div className="preview-card">
                      <span>Deployments</span>
                      <strong>24</strong>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>

          <div className="settings-actions">
            <button
              className="settings-reset-button"
              type="button"
              onClick={handleReset}
            >
              Reset to defaults
            </button>

            <button
              className="settings-save-button"
              type="button"
              onClick={handleSave}
            >
              Save settings
            </button>
          </div>

          {savedMessage && (
            <p className="settings-message">{savedMessage}</p>
          )}
        </main>
      </div>
    </div>
  );
}

interface ColourSettingProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
}

function ColourSetting({
  label,
  value,
  onChange,
}: ColourSettingProps) {
  return (
    <label className="colour-setting">
      <span>{label}</span>

      <div className="colour-control">
        <input
          type="color"
          value={value}
          onChange={(event) => onChange(event.target.value)}
        />

        <input
          type="text"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          maxLength={7}
        />
      </div>
    </label>
  );
}

interface ToggleSettingProps {
  label: string;
  description: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}

function ToggleSetting({
  label,
  description,
  checked,
  onChange,
}: ToggleSettingProps) {
  return (
    <label className="toggle-setting">
      <div>
        <strong>{label}</strong>
        <p>{description}</p>
      </div>

      <input
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
      />
    </label>
  );
}