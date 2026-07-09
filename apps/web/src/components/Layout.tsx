import { useState } from "react";
import { NavLink, Outlet } from "react-router-dom";

type LayoutProps = {
  currentUserName?: string;
  onLogout: () => void;
};

const navStyle = ({ isActive }: { isActive: boolean }) => ({
  display: "block",
  padding: "12px 16px",
  borderRadius: "10px",
  backgroundColor: isActive ? "#1e40af" : "#2563eb",
  color: "#ffffff",
  textDecoration: "none",
  fontWeight: 600,
});

export default function Layout({
  currentUserName = "admin",
  onLogout,
}: LayoutProps) {
  const [cloudOpsOpen, setCloudOpsOpen] = useState(true);
  const [gameOpsOpen, setGameOpsOpen] = useState(true);

  return (
    <div>
      <header style={headerStyle}>
        <h1>CloudOps Command Center</h1>

        <div>
          <span style={{ marginRight: "15px" }}>
            Welcome {currentUserName}
          </span>
          <button onClick={onLogout}>Logout</button>
        </div>
      </header>

      <div style={{ display: "flex", minHeight: "90vh" }}>
        <aside style={sidebarStyle}>
          <button
            style={sectionButtonStyle}
            onClick={() => setCloudOpsOpen((open) => !open)}
          >
            {cloudOpsOpen ? "▼" : "▶"} CloudOps
          </button>

          {cloudOpsOpen && (
            <div style={sectionLinksStyle}>
              <NavLink to="/dashboard" style={navStyle}>
                Dashboard
              </NavLink>

              <NavLink to="/users" style={navStyle}>
                Users
              </NavLink>

              <NavLink to="/deployments" style={navStyle}>
                Deployments
              </NavLink>

              <NavLink to="/incidents" style={navStyle}>
                Incidents
              </NavLink>

              <NavLink to="/settings" style={navStyle}>
                Settings
              </NavLink>
            </div>
          )}

          <button
            style={sectionButtonStyle}
            onClick={() => setGameOpsOpen((open) => !open)}
          >
            {gameOpsOpen ? "▼" : "▶"} GameOps
          </button>

          {gameOpsOpen && (
            <div style={sectionLinksStyle}>
              <NavLink to="/gameops" style={gameNavStyle}>
                Overview
              </NavLink>
            
              <NavLink to="/game/nebula-arena" style={gameNavStyle}>
                Play Nebula Arena
              </NavLink>

              <NavLink to="/gameops/servers" style={gameNavStyle}>
                Server Manager
              </NavLink>

              <NavLink to="/gameops/reports" style={gameNavStyle}>
                Player Reports
              </NavLink>

              <NavLink to="/gameops/matchmaking" style={gameNavStyle}>
                Matchmaking
              </NavLink>

              <NavLink to="/gameops/updates" style={gameNavStyle}>
                Game Updates
              </NavLink>

              <NavLink to="/gameops/anticheat" style={gameNavStyle}>
                Anti-Cheat
              </NavLink>

              <NavLink to="/gameops/analytics" style={gameNavStyle}>
                Analytics
              </NavLink>
            </div>
          )}
        </aside>

        <main style={{ flex: 1, padding: "20px" }}>
          <Outlet />
        </main>
      </div>
    </div>
  );
}

const gameNavStyle = ({ isActive }: { isActive: boolean }) => ({
  display: "block",
  padding: "12px 16px",
  borderRadius: "10px",
  backgroundColor: isActive ? "#5b21b6" : "#7c3aed",
  color: "#ffffff",
  textDecoration: "none",
  fontWeight: 600,
});

const headerStyle = {
  display: "flex",
  justifyContent: "space-between",
  alignItems: "center",
  padding: "20px",
  borderBottom: "1px solid #ddd",
};

const sidebarStyle = {
  width: "270px",
  padding: "20px",
  borderRight: "1px solid #ddd",
  display: "flex",
  flexDirection: "column" as const,
  gap: "14px",
};

const sectionButtonStyle = {
  padding: "14px 16px",
  borderRadius: "10px",
  border: "1px solid #374151",
  backgroundColor: "#111827",
  color: "#ffffff",
  fontWeight: 800,
  textAlign: "left" as const,
  cursor: "pointer",
};

const sectionLinksStyle = {
  display: "flex",
  flexDirection: "column" as const,
  gap: "10px",
  marginLeft: "14px",
};