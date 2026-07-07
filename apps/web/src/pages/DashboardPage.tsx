import { Link } from "react-router-dom";
import type { User } from "../types/user";

interface DashboardPageProps {
  currentUser: User | null;
  onLogout: () => void;
}

export default function DashboardPage({
  currentUser,
  onLogout,
}: DashboardPageProps) {
  return (
    <div>
      <header>
        <h1>CloudOps Command Center</h1>
        <p>Welcome {currentUser?.username || "back"}</p>
        <button onClick={onLogout}>Logout</button>
      </header>

      <hr />

      <section>
        <h2>Dashboard</h2>

        <div>
          <Link to="/users">
            <button>👥 Users</button>
          </Link>

          <Link to="/deployments">
            <button>🚀 Deployments</button>
          </Link>

          <Link to="/incidents">
            <button>⚠ Incidents</button>
          </Link>

          <Link to="/settings">
            <button>⚙ Settings</button>
          </Link>
        </div>
      </section>

      <section>
        <h3>System Overview</h3>
        <ul>
          <li>API Status: Online</li>
          <li>Database: Connected</li>
          <li>Active Users: 1</li>
          <li>Open Incidents: 0</li>
        </ul>
      </section>
    </div>
  );
}