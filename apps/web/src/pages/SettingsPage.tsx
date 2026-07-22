import { useEffect, useMemo, useState } from "react";
import { applyAppearanceSettings } from "../utils/ApplySettings";
import {
  getAppSettings,
  resetAppSettings,
  saveAppSettings,
} from "../services/settingsStorage";
import type {
  AccountSettings,
  AdministrationSettings,
  AppSettings,
  AppearanceSettings,
  DashboardSettings,
  NotificationSettings,
  TicketSettings,
} from "../types/settings";
import "./SettingsPage.css";

type SettingsSection =
  | "appearance"
  | "account"
  | "dashboard"
  | "tickets"
  | "notifications"
  | "administration";

const sectionLabels: Record<SettingsSection, string> = {
  appearance: "Appearance",
  account: "Account",
  dashboard: "Dashboard",
  tickets: "Ticket Preferences",
  notifications: "Notifications",
  administration: "Administration",
};

export default function SettingsPage() {
  const [settings, setSettings] = useState<AppSettings>(getAppSettings);
  const [activeSection, setActiveSection] = useState<SettingsSection>("appearance");
  const [savedMessage, setSavedMessage] = useState("");
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);

  const currentUser = useMemo(() => {
    try {
      return JSON.parse(localStorage.getItem("current_user") ?? "null") as {
        username?: string;
        email?: string;
        role?: string;
      } | null;
    } catch {
      return null;
    }
  }, []);

  const isAdmin = currentUser?.role?.toLowerCase() === "admin";

  useEffect(() => {
    applyAppearanceSettings(settings.appearance);
  }, [settings.appearance]);

  function updateGroup<K extends keyof AppSettings>(
    group: K,
    patch: Partial<AppSettings[K]>,
  ) {
    setSettings((current) => ({
      ...current,
      [group]: { ...current[group], ...patch },
    }));
    setHasUnsavedChanges(true);
    setSavedMessage("");
  }

  function handleSave() {
    saveAppSettings(settings);
    applyAppearanceSettings(settings.appearance);
    setHasUnsavedChanges(false);
    setSavedMessage("Settings saved successfully.");
  }

  function handleReset() {
    if (!window.confirm("Reset every setting to its default value?")) {
      return;
    }

    const resetSettings = resetAppSettings();
    setSettings(resetSettings);
    applyAppearanceSettings(resetSettings.appearance);
    setHasUnsavedChanges(false);
    setSavedMessage("All settings were reset to defaults.");
  }

  function exportSettings() {
    const blob = new Blob([JSON.stringify(settings, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "cloudops-settings.json";
    link.click();
    URL.revokeObjectURL(url);
  }

  function importSettings(file: File | undefined) {
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      try {
        const imported = JSON.parse(String(reader.result)) as AppSettings;
        if (!imported.appearance || !imported.account || !imported.dashboard) {
          throw new Error("Invalid settings file");
        }
        setSettings(imported);
        setHasUnsavedChanges(true);
        setSavedMessage("Settings imported. Review them, then click Save settings.");
      } catch {
        setSavedMessage("The selected file is not a valid CloudOps settings export.");
      }
    };
    reader.readAsText(file);
  }

  return (
    <div className="settings-page">
      <header className="settings-heading">
        <div>
          <h1>Settings</h1>
          <p>Customise your workspace, alerts, dashboard and platform behaviour.</p>
        </div>
        <span className={hasUnsavedChanges ? "settings-status unsaved" : "settings-status"}>
          {hasUnsavedChanges ? "Unsaved changes" : "All changes saved"}
        </span>
      </header>

      <div className="settings-layout">
        <aside className="settings-sidebar" aria-label="Settings sections">
          {(Object.keys(sectionLabels) as SettingsSection[]).map((section) => {
            if (section === "administration" && !isAdmin) return null;

            return (
              <button
                key={section}
                className={`settings-nav-item ${activeSection === section ? "active" : ""}`}
                type="button"
                onClick={() => setActiveSection(section)}
              >
                {sectionLabels[section]}
              </button>
            );
          })}

          <div className="settings-sidebar-actions">
            <button type="button" onClick={exportSettings}>Export settings</button>
            <label className="settings-import-button">
              Import settings
              <input
                type="file"
                accept="application/json,.json"
                onChange={(event) => importSettings(event.target.files?.[0])}
              />
            </label>
          </div>
        </aside>

        <main className="settings-content">
          {activeSection === "appearance" && (
            <AppearancePanel
              value={settings.appearance}
              onChange={(patch) => updateGroup("appearance", patch)}
            />
          )}

          {activeSection === "account" && (
            <AccountPanel
              value={settings.account}
              currentUser={currentUser}
              onChange={(patch) => updateGroup("account", patch)}
            />
          )}

          {activeSection === "dashboard" && (
            <DashboardPanel
              value={settings.dashboard}
              onChange={(patch) => updateGroup("dashboard", patch)}
            />
          )}

          {activeSection === "tickets" && (
            <TicketsPanel
              value={settings.tickets}
              onChange={(patch) => updateGroup("tickets", patch)}
            />
          )}

          {activeSection === "notifications" && (
            <NotificationsPanel
              value={settings.notifications}
              onChange={(patch) => updateGroup("notifications", patch)}
            />
          )}

          {activeSection === "administration" && isAdmin && (
            <AdministrationPanel
              value={settings.administration}
              onChange={(patch) => updateGroup("administration", patch)}
            />
          )}

          <div className="settings-actions">
            <button className="settings-reset-button" type="button" onClick={handleReset}>
              Reset all settings
            </button>
            <button className="settings-save-button" type="button" onClick={handleSave}>
              Save settings
            </button>
          </div>

          {savedMessage && <p className="settings-message" aria-live="polite">{savedMessage}</p>}
        </main>
      </div>
    </div>
  );
}

function PanelHeading({ title, description }: { title: string; description: string }) {
  return (
    <div className="settings-section-heading">
      <h2>{title}</h2>
      <p>{description}</p>
    </div>
  );
}

function AppearancePanel({
  value,
  onChange,
}: {
  value: AppearanceSettings;
  onChange: (patch: Partial<AppearanceSettings>) => void;
}) {
  return (
    <>
      <section className="settings-section">
        <PanelHeading title="Appearance" description="Change the theme, typography and overall spacing." />
        <div className="settings-grid">
          <SelectField
            label="Theme"
            value={value.theme}
            options={[
              ["light", "Light"],
              ["dark", "Dark"],
              ["system", "Use system setting"],
            ]}
            onChange={(theme) => onChange({ theme: theme as AppearanceSettings["theme"] })}
          />
          <SelectField
            label="Font family"
            value={value.fontFamily}
            options={[
              ["Inter, Arial, sans-serif", "Inter"],
              ["Arial, sans-serif", "Arial"],
              ["Verdana, sans-serif", "Verdana"],
              ["Georgia, serif", "Georgia"],
              ["'Courier New', monospace", "Courier New"],
              ["Tahoma, sans-serif", "Tahoma"],
            ]}
            onChange={(fontFamily) => onChange({ fontFamily })}
          />
          <SelectField
            label="Layout density"
            value={value.layoutDensity}
            options={[
              ["compact", "Compact"],
              ["comfortable", "Comfortable"],
              ["spacious", "Spacious"],
            ]}
            onChange={(layoutDensity) =>
              onChange({ layoutDensity: layoutDensity as AppearanceSettings["layoutDensity"] })
            }
          />
          <label className="settings-field">
            <span>Font size: {value.fontSize}px</span>
            <input
              type="range"
              min="12"
              max="22"
              value={value.fontSize}
              onChange={(event) => onChange({ fontSize: Number(event.target.value) })}
            />
          </label>
        </div>
      </section>

      <section className="settings-section">
        <PanelHeading title="Colours" description="Choose the colours used across the application." />
        <div className="colour-grid">
          <ColourSetting label="Accent" value={value.accentColor} onChange={(accentColor) => onChange({ accentColor })} />
          <ColourSetting label="Header" value={value.headerColor} onChange={(headerColor) => onChange({ headerColor })} />
          <ColourSetting label="Sidebar" value={value.sidebarColor} onChange={(sidebarColor) => onChange({ sidebarColor })} />
          <ColourSetting label="Background" value={value.backgroundColor} onChange={(backgroundColor) => onChange({ backgroundColor })} />
          <ColourSetting label="Cards and panels" value={value.surfaceColor} onChange={(surfaceColor) => onChange({ surfaceColor })} />
          <ColourSetting label="Body text" value={value.textColor} onChange={(textColor) => onChange({ textColor })} />
          <ColourSetting label="Headings" value={value.headingColor} onChange={(headingColor) => onChange({ headingColor })} />
        </div>
      </section>

      <section className="settings-section">
        <PanelHeading title="Accessibility and layout" description="Adjust motion, contrast and navigation behaviour." />
        <div className="toggle-list">
          <ToggleSetting label="Collapse the main sidebar" description="Use a narrower application navigation sidebar." checked={value.sidebarCollapsed} onChange={(sidebarCollapsed) => onChange({ sidebarCollapsed })} />
          <ToggleSetting label="Reduce motion" description="Minimise animations and transition effects." checked={value.reducedMotion} onChange={(reducedMotion) => onChange({ reducedMotion })} />
          <ToggleSetting label="High contrast" description="Increase contrast between interface elements." checked={value.highContrast} onChange={(highContrast) => onChange({ highContrast })} />
          <ToggleSetting label="Rounded interface" description="Use rounded corners on cards and controls." checked={value.roundedCorners} onChange={(roundedCorners) => onChange({ roundedCorners })} />
        </div>
      </section>

      <section className="settings-section">
        <PanelHeading title="Live preview" description="The preview updates immediately as you change appearance settings." />
        <div className="settings-preview">
          <div className="preview-header"><strong>CloudOps Command Center</strong><button type="button">Create Ticket</button></div>
          <div className="preview-body">
            <div className="preview-sidebar"><span className="preview-sidebar-active">Dashboard</span><span>Deployments</span><span>Tickets</span><span>Settings</span></div>
            <div className="preview-content">
              <h3>Dashboard Overview</h3>
              <p>This preview uses your selected colours, font and spacing.</p>
              <div className="preview-cards"><div className="preview-card"><span>Open Tickets</span><strong>12</strong></div><div className="preview-card"><span>Deployments</span><strong>24</strong></div></div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

function AccountPanel({
  value,
  currentUser,
  onChange,
}: {
  value: AccountSettings;
  currentUser: { username?: string; email?: string; role?: string } | null;
  onChange: (patch: Partial<AccountSettings>) => void;
}) {
  return (
    <section className="settings-section">
      <PanelHeading title="Account" description="Set your display and regional preferences." />
      <div className="account-summary">
        <div className="account-avatar">{(value.displayName || currentUser?.username || "U").slice(0, 1).toUpperCase()}</div>
        <div><strong>{currentUser?.username ?? "Current user"}</strong><p>{currentUser?.email ?? "No email available"} · {currentUser?.role ?? "user"}</p></div>
      </div>
      <div className="settings-grid">
        <TextField label="Display name" value={value.displayName} placeholder={currentUser?.username ?? "Your name"} onChange={(displayName) => onChange({ displayName })} />
        <SelectField label="Time zone" value={value.timezone} options={[["Australia/Sydney", "Australia/Sydney"], ["Australia/Brisbane", "Australia/Brisbane"], ["Australia/Perth", "Australia/Perth"], ["UTC", "UTC"], ["America/New_York", "America/New_York"], ["Europe/London", "Europe/London"]]} onChange={(timezone) => onChange({ timezone })} />
        <SelectField label="Date format" value={value.dateFormat} options={[["DD/MM/YYYY", "DD/MM/YYYY"], ["MM/DD/YYYY", "MM/DD/YYYY"], ["YYYY-MM-DD", "YYYY-MM-DD"]]} onChange={(dateFormat) => onChange({ dateFormat: dateFormat as AccountSettings["dateFormat"] })} />
        <SelectField label="Time format" value={value.timeFormat} options={[["24-hour", "24-hour"], ["12-hour", "12-hour"]]} onChange={(timeFormat) => onChange({ timeFormat: timeFormat as AccountSettings["timeFormat"] })} />
        <SelectField label="Default landing page" value={value.defaultLandingPage} options={[["/dashboard", "Dashboard"], ["/deployments", "Deployments"], ["/incidents", "Incidents / Tickets"], ["/gameops", "GameOps"]]} onChange={(defaultLandingPage) => onChange({ defaultLandingPage: defaultLandingPage as AccountSettings["defaultLandingPage"] })} />
      </div>
      <div className="settings-callout">Password and email changes should be handled through authenticated backend endpoints. This page stores interface preferences only.</div>
    </section>
  );
}

function DashboardPanel({ value, onChange }: { value: DashboardSettings; onChange: (patch: Partial<DashboardSettings>) => void }) {
  return (
    <section className="settings-section">
      <PanelHeading title="Dashboard" description="Choose what appears on your dashboard and how frequently it refreshes." />
      <div className="settings-grid">
        <SelectField label="Refresh interval" value={String(value.refreshIntervalSeconds)} options={[["0", "Manual only"], ["30", "Every 30 seconds"], ["60", "Every minute"], ["300", "Every 5 minutes"], ["900", "Every 15 minutes"]]} onChange={(refreshIntervalSeconds) => onChange({ refreshIntervalSeconds: Number(refreshIntervalSeconds) })} />
      </div>
      <h3 className="settings-subheading">Visible dashboard widgets</h3>
      <div className="toggle-list">
        <ToggleSetting label="API health" description="Show backend service health." checked={value.showApiHealth} onChange={(showApiHealth) => onChange({ showApiHealth })} />
        <ToggleSetting label="User totals" description="Show the number of platform users." checked={value.showUsers} onChange={(showUsers) => onChange({ showUsers })} />
        <ToggleSetting label="Deployment statistics" description="Show deployment counts and status." checked={value.showDeployments} onChange={(showDeployments) => onChange({ showDeployments })} />
        <ToggleSetting label="Open tickets" description="Show open incident and ticket totals." checked={value.showOpenTickets} onChange={(showOpenTickets) => onChange({ showOpenTickets })} />
        <ToggleSetting label="Recent activity" description="Show recent platform activity." checked={value.showRecentActivity} onChange={(showRecentActivity) => onChange({ showRecentActivity })} />
        <ToggleSetting label="GameOps summary" description="Show game operations information." checked={value.showGameOps} onChange={(showGameOps) => onChange({ showGameOps })} />
      </div>
    </section>
  );
}

function TicketsPanel({ value, onChange }: { value: TicketSettings; onChange: (patch: Partial<TicketSettings>) => void }) {
  return (
    <section className="settings-section">
      <PanelHeading title="Ticket preferences" description="Configure default filters and ticket list behaviour." />
      <div className="settings-grid">
        <SelectField label="Default status filter" value={value.defaultStatus} options={[["all", "All statuses"], ["open", "Open"], ["in_progress", "In progress"], ["resolved", "Resolved"], ["closed", "Closed"]]} onChange={(defaultStatus) => onChange({ defaultStatus: defaultStatus as TicketSettings["defaultStatus"] })} />
        <SelectField label="Default priority filter" value={value.defaultPriority} options={[["all", "All priorities"], ["low", "Low"], ["medium", "Medium"], ["high", "High"], ["critical", "Critical"]]} onChange={(defaultPriority) => onChange({ defaultPriority: defaultPriority as TicketSettings["defaultPriority"] })} />
        <SelectField label="Tickets per page" value={String(value.ticketsPerPage)} options={[["10", "10"], ["20", "20"], ["50", "50"], ["100", "100"]]} onChange={(ticketsPerPage) => onChange({ ticketsPerPage: Number(ticketsPerPage) })} />
        <SelectField label="Auto-refresh interval" value={String(value.autoRefreshSeconds)} options={[["30", "30 seconds"], ["60", "1 minute"], ["300", "5 minutes"]]} onChange={(autoRefreshSeconds) => onChange({ autoRefreshSeconds: Number(autoRefreshSeconds) })} />
      </div>
      <div className="toggle-list settings-toggle-spacing">
        <ToggleSetting label="Automatically refresh tickets" description="Reload ticket data at the selected interval." checked={value.autoRefresh} onChange={(autoRefresh) => onChange({ autoRefresh })} />
        <ToggleSetting label="Assigned to me only" description="Start with tickets assigned to the current user." checked={value.assignedToMeOnly} onChange={(assignedToMeOnly) => onChange({ assignedToMeOnly })} />
        <ToggleSetting label="Show closed tickets" description="Include closed tickets in default results." checked={value.showClosedTickets} onChange={(showClosedTickets) => onChange({ showClosedTickets })} />
        <ToggleSetting label="Confirm before deleting" description="Require confirmation before a ticket is deleted." checked={value.confirmBeforeDelete} onChange={(confirmBeforeDelete) => onChange({ confirmBeforeDelete })} />
      </div>
    </section>
  );
}

function NotificationsPanel({ value, onChange }: { value: NotificationSettings; onChange: (patch: Partial<NotificationSettings>) => void }) {
  return (
    <section className="settings-section">
      <PanelHeading title="Notifications" description="Choose which events should alert you." />
      <div className="toggle-list">
        <ToggleSetting label="In-app notifications" description="Show notifications inside CloudOps Command Center." checked={value.inAppNotifications} onChange={(inAppNotifications) => onChange({ inAppNotifications })} />
        <ToggleSetting label="Email notifications" description="Allow email delivery when backend email support is configured." checked={value.emailNotifications} onChange={(emailNotifications) => onChange({ emailNotifications })} />
        <ToggleSetting label="Ticket assigned" description="Alert when a ticket is assigned to you." checked={value.ticketAssigned} onChange={(ticketAssigned) => onChange({ ticketAssigned })} />
        <ToggleSetting label="Ticket status changed" description="Alert when a tracked ticket changes status." checked={value.ticketStatusChanged} onChange={(ticketStatusChanged) => onChange({ ticketStatusChanged })} />
        <ToggleSetting label="Deployment failed" description="Alert when a deployment fails." checked={value.deploymentFailed} onChange={(deploymentFailed) => onChange({ deploymentFailed })} />
        <ToggleSetting label="Critical incident" description="Alert when a critical incident is created." checked={value.criticalIncident} onChange={(criticalIncident) => onChange({ criticalIncident })} />
        <ToggleSetting label="GameOps alerts" description="Alert for server, anti-cheat and game update events." checked={value.gameOpsAlerts} onChange={(gameOpsAlerts) => onChange({ gameOpsAlerts })} />
        <ToggleSetting label="Quiet hours" description="Suppress non-critical notifications during selected hours." checked={value.quietHoursEnabled} onChange={(quietHoursEnabled) => onChange({ quietHoursEnabled })} />
      </div>
      {value.quietHoursEnabled && (
        <div className="settings-grid settings-toggle-spacing">
          <TimeField label="Quiet hours start" value={value.quietHoursStart} onChange={(quietHoursStart) => onChange({ quietHoursStart })} />
          <TimeField label="Quiet hours end" value={value.quietHoursEnd} onChange={(quietHoursEnd) => onChange({ quietHoursEnd })} />
        </div>
      )}
    </section>
  );
}

function AdministrationPanel({
  value,
  onChange,
}: {
  value: AdministrationSettings;
  onChange: (patch: Partial<AdministrationSettings>) => void;
}) {
  return (
    <>
      <section className="settings-section">
        <PanelHeading
          title="Administration"
          description="Configure platform-wide defaults and feature access."
        />

        <div className="settings-grid">
          <TextField
            label="Organisation name"
            value={value.organizationName}
            onChange={(organizationName) => onChange({ organizationName })}
          />

          <TextField
            label="Application name"
            value={value.applicationName}
            onChange={(applicationName) => onChange({ applicationName })}
          />

          <TextField
            label="Ticket prefix"
            value={value.ticketPrefix}
            maxLength={8}
            onChange={(ticketPrefix) =>
              onChange({ ticketPrefix: ticketPrefix.toUpperCase() })
            }
          />

          <SelectField
            label="Default user role"
            value={value.defaultUserRole}
            options={[
              ["user", "User"],
              ["viewer", "Viewer"],
              ["engineer", "Engineer"],
              ["admin", "Admin"],
            ]}
            onChange={(defaultUserRole) =>
              onChange({
                defaultUserRole:
                  defaultUserRole as AdministrationSettings["defaultUserRole"],
              })
            }
          />
        </div>

        <div className="toggle-list settings-toggle-spacing">
          <ToggleSetting
            label="Enable public signup"
            description="Show the public account creation page."
            checked={value.enableSignup}
            onChange={(enableSignup) => onChange({ enableSignup })}
          />

          <ToggleSetting
            label="Maintenance mode"
            description="Mark the platform as unavailable for non-admin users."
            checked={value.maintenanceMode}
            onChange={(maintenanceMode) => onChange({ maintenanceMode })}
          />
        </div>
      </section>

      <section className="settings-section">
        <PanelHeading
          title="Feature flags"
          description="Control which GameOps features are visible."
        />

        <div className="toggle-list">
          <ToggleSetting
            label="Game Launcher"
            description="Enable the Game Launcher page."
            checked={value.enableGameLauncher}
            onChange={(enableGameLauncher) =>
              onChange({ enableGameLauncher })
            }
          />

          <ToggleSetting
            label="Player Reports"
            description="Enable player report workflows."
            checked={value.enablePlayerReports}
            onChange={(enablePlayerReports) =>
              onChange({ enablePlayerReports })
            }
          />

          <ToggleSetting
            label="Code of Conduct"
            description="Enable player conduct policies and moderation controls."
            checked={value.enableCodeOfConduct}
            onChange={(enableCodeOfConduct) =>
              onChange({ enableCodeOfConduct })
            }
          />

          <ToggleSetting
            label="Analytics"
            description="Enable game analytics pages."
            checked={value.enableAnalytics}
            onChange={(enableAnalytics) =>
              onChange({ enableAnalytics })
            }
          />
        </div>
      </section>

      <section className="settings-section danger-zone">
        <PanelHeading
          title="Danger zone"
          description="These controls affect the whole platform."
        />

        <p>
          Administrative values are currently stored in this browser. Connect
          them to protected backend settings endpoints before using them in
          production.
        </p>
      </section>
    </>
  );
}

function SelectField({ label, value, options, onChange }: { label: string; value: string; options: Array<[string, string]>; onChange: (value: string) => void }) {
  return <label className="settings-field"><span>{label}</span><select value={value} onChange={(event) => onChange(event.target.value)}>{options.map(([optionValue, text]) => <option key={optionValue} value={optionValue}>{text}</option>)}</select></label>;
}

function TextField({ label, value, placeholder, maxLength, onChange }: { label: string; value: string; placeholder?: string; maxLength?: number; onChange: (value: string) => void }) {
  return <label className="settings-field"><span>{label}</span><input type="text" value={value} placeholder={placeholder} maxLength={maxLength} onChange={(event) => onChange(event.target.value)} /></label>;
}

function TimeField({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return <label className="settings-field"><span>{label}</span><input type="time" value={value} onChange={(event) => onChange(event.target.value)} /></label>;
}

function ColourSetting({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return <label className="colour-setting"><span>{label}</span><div className="colour-control"><input type="color" value={value} onChange={(event) => onChange(event.target.value)} /><input type="text" value={value} maxLength={7} pattern="#[0-9a-fA-F]{6}" onChange={(event) => onChange(event.target.value)} /></div></label>;
}

function ToggleSetting({ label, description, checked, onChange }: { label: string; description: string; checked: boolean; onChange: (checked: boolean) => void }) {
  return <label className="toggle-setting"><div><strong>{label}</strong><p>{description}</p></div><input type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} /></label>;
}
