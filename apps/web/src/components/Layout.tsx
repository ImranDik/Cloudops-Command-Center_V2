import { useEffect, useState } from "react";
import { NavLink, Outlet, useLocation } from "react-router-dom";
import { getAppSettings } from "../services/settingsStorage";
import type { AppSettings } from "../types/settings";
import type { AppRole } from "../utils/roles";
import { isViewer, ROLE_LABELS } from "../utils/roles";

type LayoutProps = {
  currentUserName?: string;
  currentUserRole?: AppRole;
  onLogout: () => void;
};

export default function Layout({
  currentUserName = "admin",
  currentUserRole = "viewer",
  onLogout,
}: LayoutProps) {
  const location = useLocation();

  const [cloudOpsOpen, setCloudOpsOpen] = useState(true);
  const [gameOpsOpen, setGameOpsOpen] = useState(true);
  const [codeOfConductOpen, setCodeOfConductOpen] = useState(
    location.pathname.startsWith("/gameops/code-of-conduct"),
  );

  const [settings, setSettings] = useState<AppSettings>(getAppSettings);

  useEffect(() => {
    const handleSettingsChanged = (event: Event) => {
      const customEvent = event as CustomEvent<AppSettings>;
      setSettings(customEvent.detail ?? getAppSettings());
    };

    window.addEventListener(
      "cloudops-settings-changed",
      handleSettingsChanged,
    );

    return () =>
      window.removeEventListener(
        "cloudops-settings-changed",
        handleSettingsChanged,
      );
  }, []);

  useEffect(() => {
    if (location.pathname.startsWith("/gameops/code-of-conduct")) {
      setGameOpsOpen(true);
      setCodeOfConductOpen(true);
    }
  }, [location.pathname]);

  const collapsed = settings.appearance.sidebarCollapsed;

  const appName =
    settings.administration.applicationName ||
    "CloudOps Command Center";

  const features = settings.administration;
  const viewerOnly = isViewer(currentUserRole);

  const navStyle = ({ isActive }: { isActive: boolean }) => ({
    display: "block",
    padding: collapsed ? "11px 8px" : "11px 14px",
    borderRadius: "calc(var(--app-radius) - 4px)",
    backgroundColor: isActive
      ? "var(--app-accent)"
      : "transparent",
    color: "#ffffff",
    textDecoration: "none",
    fontWeight: 700,
    textAlign: collapsed
      ? ("center" as const)
      : ("left" as const),
    whiteSpace: "nowrap" as const,
    overflow: "hidden",
    textOverflow: "ellipsis",
  });

  const subNavStyle = ({
    isActive,
  }: {
    isActive: boolean;
  }) => ({
    display: "block",
    padding: collapsed ? "9px 5px" : "9px 12px",
    borderRadius: "calc(var(--app-radius) - 6px)",
    backgroundColor: isActive
      ? "color-mix(in srgb, var(--app-accent) 30%, transparent)"
      : "transparent",
    color: isActive ? "#ffffff" : "rgba(255,255,255,0.72)",
    textDecoration: "none",
    fontSize: collapsed ? "11px" : "13px",
    fontWeight: isActive ? 800 : 600,
    textAlign: collapsed
      ? ("center" as const)
      : ("left" as const),
    whiteSpace: "nowrap" as const,
    overflow: "hidden",
    textOverflow: "ellipsis",
  });

  const gameNavStyle = navStyle;

  const isCodeOfConductRoute =
    location.pathname.startsWith("/gameops/code-of-conduct");

  return (
    <div
      style={{
        minHeight: "100vh",
        background: "var(--app-background)",
      }}
    >
      <header style={headerStyle}>
        <h1
          style={{
            margin: 0,
            color: "#ffffff",
            fontSize: "24px",
          }}
        >
          {appName}
        </h1>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "14px",
          }}
        >
          <span>
            Welcome{" "}
            {settings.account.displayName || currentUserName}
            {" · "}
            {ROLE_LABELS[currentUserRole]}
          </span>

          <button
            type="button"
            style={logoutButtonStyle}
            onClick={onLogout}
          >
            Logout
          </button>
        </div>
      </header>

      {features.maintenanceMode && (
        <div style={maintenanceStyle}>
          Maintenance mode is enabled. Non-administrator access
          should be restricted before production use.
        </div>
      )}

      <div
        style={{
          display: "flex",
          minHeight: "calc(100vh - 73px)",
        }}
      >
        <aside
          style={{
            ...sidebarStyle,
            width: collapsed ? "112px" : "270px",
          }}
        >
          {viewerOnly ? (
            <>
              <div style={viewerNoticeStyle}>
                <strong>Viewer mode</strong>
                <span>Game access only</span>
              </div>
              <NavLink
                to="/gameops/game-launcher"
                style={gameNavStyle}
              >
                {collapsed ? "Play" : "Play Jumper 3D"}
              </NavLink>
            </>
          ) : (
            <>
          <button
            type="button"
            style={sectionButtonStyle}
            onClick={() =>
              setCloudOpsOpen((open) => !open)
            }
          >
            {cloudOpsOpen ? "▼" : "▶"}{" "}
            {collapsed ? "Cloud" : "CloudOps"}
          </button>

          {cloudOpsOpen && (
            <div style={sectionLinksStyle}>
              <NavLink to="/dashboard" style={navStyle}>
                {collapsed ? "Dash" : "Dashboard"}
              </NavLink>

              <NavLink to="/users" style={navStyle}>
                Users
              </NavLink>

              <NavLink to="/deployments" style={navStyle}>
                {collapsed ? "Deploy" : "Deployments"}
              </NavLink>

              <NavLink to="/incidents" style={navStyle}>
                {collapsed ? "Tickets" : "Incidents / Tickets"}
              </NavLink>

              <NavLink to="/cloudops/faq" style={navStyle}>
                {collapsed ? "FAQ" : "CloudOps FAQ"}
              </NavLink>

              <NavLink to="/settings" style={navStyle}>
                {collapsed ? "Setup" : "Settings"}
              </NavLink>
            </div>
          )}

          <button
            type="button"
            style={sectionButtonStyle}
            onClick={() => setGameOpsOpen((open) => !open)}
          >
            {gameOpsOpen ? "▼" : "▶"}{" "}
            {collapsed ? "Game" : "GameOps"}
          </button>

          {gameOpsOpen && (
            <div style={sectionLinksStyle}>
              <NavLink to="/gameops" end style={gameNavStyle}>
                {collapsed ? "Home" : "Overview"}
              </NavLink>

              {features.enableGameLauncher && (
                <NavLink
                  to="/gameops/game-launcher"
                  style={gameNavStyle}
                >
                  {collapsed ? "Launch" : "Game Launcher"}
                </NavLink>
              )}

              <NavLink
                to="/gameops/servers"
                style={gameNavStyle}
              >
                {collapsed ? "Servers" : "Server Manager"}
              </NavLink>

              {features.enablePlayerReports && (
                <NavLink
                  to="/gameops/reports"
                  style={gameNavStyle}
                >
                  {collapsed ? "Reports" : "Player Reports"}
                </NavLink>
              )}

              <NavLink
                to="/gameops/updates"
                style={gameNavStyle}
              >
                {collapsed ? "Updates" : "Game Updates"}
              </NavLink>

              {features.enableCodeOfConduct && (
                <div style={dropdownContainerStyle}>
                  <button
                    type="button"
                    style={{
                      ...conductDropdownButtonStyle,
                      padding: collapsed
                        ? "11px 8px"
                        : "11px 14px",
                      background: isCodeOfConductRoute
                        ? "color-mix(in srgb, var(--app-accent) 22%, transparent)"
                        : "transparent",
                      borderColor: isCodeOfConductRoute
                        ? "color-mix(in srgb, var(--app-accent) 65%, transparent)"
                        : "transparent",
                      textAlign: collapsed
                        ? "center"
                        : "left",
                    }}
                    onClick={() =>
                      setCodeOfConductOpen((open) => !open)
                    }
                    aria-expanded={codeOfConductOpen}
                    aria-controls="code-of-conduct-submenu"
                  >
                    <span
                      style={{
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {collapsed
                        ? "Conduct"
                        : "Code of Conduct"}
                    </span>

                    {!collapsed && (
                      <span
                        style={{
                          display: "inline-block",
                          marginLeft: "8px",
                          transform: codeOfConductOpen
                            ? "rotate(0deg)"
                            : "rotate(-90deg)",
                          transition: "transform 160ms ease",
                        }}
                        aria-hidden="true"
                      >
                        ▼
                      </span>
                    )}
                  </button>

                  {codeOfConductOpen && (
                    <div
                      id="code-of-conduct-submenu"
                      style={{
                        ...submenuStyle,
                        marginLeft: collapsed ? 0 : "14px",
                        paddingLeft: collapsed ? 0 : "10px",
                        borderLeft: collapsed
                          ? "none"
                          : "1px solid rgba(255,255,255,0.18)",
                      }}
                    >
                      <NavLink
                        to="/gameops/code-of-conduct"
                        end
                        style={subNavStyle}
                      >
                        {collapsed ? "Over" : "Overview"}
                      </NavLink>

                      <NavLink
                        to="/gameops/code-of-conduct/rules"
                        style={subNavStyle}
                      >
                        {collapsed ? "Rules" : "Game Rules"}
                      </NavLink>

                      <NavLink
                        to="/gameops/code-of-conduct/moderation"
                        style={subNavStyle}
                      >
                        {collapsed
                          ? "Mod"
                          : "Moderator Policies"}
                      </NavLink>

                      <NavLink
                        to="/gameops/code-of-conduct/enforcement"
                        style={subNavStyle}
                      >
                        {collapsed
                          ? "Matrix"
                          : "Enforcement Matrix"}
                      </NavLink>

                      <NavLink
                        to="/gameops/code-of-conduct/appeals"
                        style={subNavStyle}
                      >
                        Appeals
                      </NavLink>

                      <NavLink
                        to="/gameops/code-of-conduct/history"
                        style={subNavStyle}
                      >
                        {collapsed ? "History" : "Version History"}
                      </NavLink>
                    </div>
                  )}
                </div>
              )}

              <NavLink
                to="/gameops/faq"
                style={gameNavStyle}
              >
                {collapsed ? "FAQ" : "GameOps FAQ"}
              </NavLink>

              {features.enableAnalytics && (
                <NavLink
                  to="/gameops/analytics"
                  style={gameNavStyle}
                >
                  {collapsed ? "Stats" : "Analytics"}
                </NavLink>
              )}
            </div>
          )}
            </>
          )}
        </aside>

        <main
          style={{
            flex: 1,
            minWidth: 0,
            padding: "var(--app-spacing)",
          }}
        >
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

const dropdownContainerStyle = {
  display: "flex",
  flexDirection: "column" as const,
  gap: "5px",
};

const conductDropdownButtonStyle = {
  width: "100%",
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  border: "1px solid transparent",
  borderRadius: "calc(var(--app-radius) - 4px)",
  color: "#ffffff",
  fontFamily: "inherit",
  fontSize: "inherit",
  fontWeight: 700,
  cursor: "pointer",
  overflow: "hidden",
};

const submenuStyle = {
  display: "flex",
  flexDirection: "column" as const,
  gap: "4px",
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

const viewerNoticeStyle = {
  display: "flex",
  flexDirection: "column" as const,
  gap: "4px",
  padding: "12px",
  borderRadius: "calc(var(--app-radius) - 4px)",
  background: "rgba(255,255,255,0.1)",
  color: "#ffffff",
  fontSize: "12px",
};
