import { NavLink, Outlet } from "react-router-dom";

type LayoutProps = {
  currentUserName?: string;
  onLogout: () => void;
};

const navStyle = ({ isActive }: { isActive: boolean }) => ({
  display: "block",
  width: "100%",
  padding: "14px 18px",
  borderRadius: "10px",
  backgroundColor: isActive ? "#1e40af" : "#2563eb",
  color: "white",
  textDecoration: "none",
  fontWeight: 600,
  boxSizing: "border-box" as const,
});

export default function Layout({
  currentUserName = "admin",
  onLogout,
}: LayoutProps) {
  return (
    <div>
      <header
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          padding: "20px",
          borderBottom: "1px solid #ddd",
        }}
      >
        <h1>CloudOps Command Center</h1>

        <div>
          <span style={{ marginRight: "15px" }}>
            Welcome {currentUserName}
          </span>
          <button onClick={onLogout}>Logout</button>
        </div>
      </header>

      <div style={{ display: "flex", minHeight: "90vh" }}>
        <aside
          style={{
            width: "220px",
            padding: "20px",
            borderRight: "1px solid #ddd",
            display: "flex",
            flexDirection: "column",
            gap: "10px",
          }}
        >
          <NavLink to="/dashboard" style={navStyle}>
            📊 Dashboard
          </NavLink>

          <NavLink to="/users" style={navStyle}>
            👥 Users
          </NavLink>

          <NavLink to="/deployments" style={navStyle}>
            🚀 Deployments
          </NavLink>

          <NavLink to="/incidents" style={navStyle}>
            ⚠ Incidents
          </NavLink>

          <NavLink to="/settings" style={navStyle}>
            ⚙ Settings
          </NavLink>
        </aside>

        <main style={{ flex: 1, padding: "20px" }}>
          <Outlet />
        </main>
      </div>
    </div>
  );
}