import { useEffect, useState } from "react";
import { NavLink, Outlet } from "react-router-dom";
import { getAppSettings } from "../services/settingsStorage";
import type { AppSettings } from "../types/settings";

type LayoutProps = {
  currentUserName?: string;
  onLogout: () => void;
};

export default function Layout({
  currentUserName = "admin",
  onLogout,
}: LayoutProps) {
  const [cloudOpsOpen, setCloudOpsOpen] = useState(true);
  const [gameOpsOpen, setGameOpsOpen] = useState(true);
  const [settings, setSettings] = useState<AppSettings>(getAppSettings);

  useEffect(() => {
    const handleSettingsChanged = (event: Event) => {
      const customEvent = event as CustomEvent<AppSettings>;
      setSettings(customEvent.detail ?? getAppSettings());
    };

    window.addEventListener("cloudops-settings-changed", handleSettingsChanged);
    return () => window.removeEventListener("cloudops-settings-changed", handleSettingsChanged);
  }, []);

  const collapsed = settings.appearance.sidebarCollapsed;
  const appName = settings.administration.applicationName || "CloudOps Command Center";
  const features = settings.administration;

  const navStyle = ({ isActive }: { isActive: boolean }) => ({
    display: "block",
    padding: collapsed ? "11px 8px" : "11px 14px",
    borderRadius: "calc(var(--app-radius) - 4px)",
    backgroundColor: isActive ? "var(--app-accent)" : "transparent",
    color: "#ffffff",
    textDecoration: "none",
    fontWeight: 700,
    textAlign: collapsed ? ("center" as const) : ("left" as const),
    whiteSpace: "nowrap" as const,
    overflow: "hidden",
    textOverflow: "ellipsis",
  });

  const gameNavStyle = navStyle;

  return (
    <div style={{ minHeight: "100vh", background: "var(--app-background)" }}>
      <header style={headerStyle}>
        <h1 style={{ margin: 0, color: "#ffffff", fontSize: "24px" }}>{appName}</h1>

        <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
          <span>Welcome {settings.account.displayName || currentUserName}</span>
          <button style={logoutButtonStyle} onClick={onLogout}>Logout</button>
        </div>
      </header>

      {features.maintenanceMode && (
        <div style={maintenanceStyle}>
          Maintenance mode is enabled. Non-administrator access should be restricted before production use.
        </div>
      )}

      <div style={{ display: "flex", minHeight: "calc(100vh - 73px)" }}>
        <aside style={{ ...sidebarStyle, width: collapsed ? "112px" : "270px" }}>
          <button style={sectionButtonStyle} onClick={() => setCloudOpsOpen((open) => !open)}>
            {cloudOpsOpen ? "▼" : "▶"} {collapsed ? "Cloud" : "CloudOps"}
          </button>

          {cloudOpsOpen && (
            <div style={sectionLinksStyle}>
              <NavLink to="/dashboard" style={navStyle}>{collapsed ? "Dash" : "Dashboard"}</NavLink>
              <NavLink to="/users" style={navStyle}>{collapsed ? "Users" : "Users"}</NavLink>
              <NavLink to="/deployments" style={navStyle}>{collapsed ? "Deploy" : "Deployments"}</NavLink>
              <NavLink to="/incidents" style={navStyle}>{collapsed ? "Tickets" : "Incidents / Tickets"}</NavLink>
              <NavLink to="/settings" style={navStyle}>{collapsed ? "Setup" : "Settings"}</NavLink>
            </div>
          )}

          <button style={sectionButtonStyle} onClick={() => setGameOpsOpen((open) => !open)}>
            {gameOpsOpen ? "▼" : "▶"} {collapsed ? "Game" : "GameOps"}
          </button>

          {gameOpsOpen && (
            <div style={sectionLinksStyle}>
              <NavLink to="/gameops" style={gameNavStyle}>{collapsed ? "Home" : "Overview"}</NavLink>
              {features.enableGameLauncher && <NavLink to="/game-launcher" style={gameNavStyle}>{collapsed ? "Launch" : "Game Launcher"}</NavLink>}
              <NavLink to="/gameops/servers" style={gameNavStyle}>{collapsed ? "Servers" : "Server Manager"}</NavLink>
              {features.enablePlayerReports && <NavLink to="/gameops/reports" style={gameNavStyle}>{collapsed ? "Reports" : "Player Reports"}</NavLink>}
              {features.enableMatchmaking && <NavLink to="/gameops/matchmaking" style={gameNavStyle}>{collapsed ? "Match" : "Matchmaking"}</NavLink>}
              <NavLink to="/gameops/updates" style={gameNavStyle}>{collapsed ? "Updates" : "Game Updates"}</NavLink>
              {features.enableAntiCheat && <NavLink to="/gameops/anticheat" style={gameNavStyle}>{collapsed ? "A-Cheat" : "Anti-Cheat"}</NavLink>}
              {features.enableAnalytics && <NavLink to="/gameops/analytics" style={gameNavStyle}>{collapsed ? "Stats" : "Analytics"}</NavLink>}
            </div>
          )}
        </aside>

        <main style={{ flex: 1, minWidth: 0, padding: "var(--app-spacing)" }}>
          <Outlet />
        </main>
      </div>
    </div>
  );
}

const headerStyle = {
  position: "sticky" as const,
  top: 0,
  zIndex: 20,
  display: "flex",
  justifyContent: "space-between",
  alignItems: "center",
  gap: "20px",
  padding: "18px 22px",
  background: "var(--app-header)",
  color: "#ffffff",
  borderBottom: "1px solid rgba(255,255,255,0.14)",
};

const sidebarStyle = {
  position: "sticky" as const,
  top: "73px",
  alignSelf: "flex-start" as const,
  height: "calc(100vh - 73px)",
  overflowY: "auto" as const,
  flex: "0 0 auto",
  padding: "18px",
  background: "var(--app-sidebar)",
  borderRight: "1px solid rgba(255,255,255,0.12)",
  display: "flex",
  flexDirection: "column" as const,
  gap: "14px",
  transition: "width 180ms ease",
};

const sectionButtonStyle = {
  padding: "12px",
  borderRadius: "calc(var(--app-radius) - 4px)",
  border: "1px solid rgba(255,255,255,0.2)",
  background: "rgba(255,255,255,0.08)",
  color: "#ffffff",
  fontWeight: 800,
  textAlign: "left" as const,
  cursor: "pointer",
};

const sectionLinksStyle = {
  display: "flex",
  flexDirection: "column" as const,
  gap: "8px",
};

const logoutButtonStyle = {
  padding: "8px 12px",
  border: "1px solid rgba(255,255,255,0.35)",
  borderRadius: "calc(var(--app-radius) - 6px)",
  background: "transparent",
  color: "#ffffff",
  cursor: "pointer",
};

const maintenanceStyle = {
  padding: "10px 18px",
  background: "#fef3c7",
  color: "#92400e",
  borderBottom: "1px solid #fcd34d",
  fontWeight: 700,
  textAlign: "center" as const,
};
