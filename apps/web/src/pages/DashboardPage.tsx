import { useEffect, useState } from "react";
import { getDashboardStats } from "../api/dashboardApi";
import type { DashboardStats } from "../api/dashboardApi";
import StatusBadge from "../components/StatusBadge";
import { Link } from "react-router-dom";

export default function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadDashboard() {
      try {
        setError("");
        const data = await getDashboardStats();
        setStats(data);
      } catch (error) {
        if (error instanceof Error) {
          setError(error.message);
        } else {
          setError("Failed to load dashboard.");
        }
      } finally {
        setLoading(false);
      }
    }

    loadDashboard();
  }, []);

  if (loading) {
    return <h2>Loading dashboard...</h2>;
  }

  if (!stats) {
    return <h2>{error || "Unable to load dashboard."}</h2>;
  }

  return (
    <div>
      <h1>CloudOps Command Center</h1>
      
        <div style={disclaimerStyle}>
          <strong>Simulation Notice</strong>
          <p style={{ marginTop: "8px" }}>
            This application is a production-style simulation built for learning,
            portfolio, and demonstration purposes. Some dashboards, metrics, deployments,
            incidents, and operational data are generated or simulated and do not
            represent live production infrastructure.
          </p>
        </div>

      


      <Link to="/gameops" style={gameOpsButtonStyle}>
        GameOps Command Center
      </Link>

      <section>
        <h2>System Overview</h2>

        <ul>
          <li>
            API Status: <StatusBadge status={stats.apiHealth} />
          </li>

          <li>
            Database Status: <StatusBadge status={stats.databaseHealth} />
          </li>

          <li>Total Users: {stats.totalUsers}</li>

          <li>Total Deployments: {stats.totalDeployments}</li>

          <li>Open Incidents / Tickets: {stats.openIncidents}</li>
        </ul>
      </section>

      <section style={{ marginTop: "30px" }}>
        <h2>Recent Activity</h2>

        {stats.recentActivity.length === 0 ? (
          <p>No recent activity.</p>
        ) : (
          <ul>
            {stats.recentActivity.map((activity, index) => (
              <li key={index}>{activity}</li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

const gameOpsButtonStyle = {
  display: "inline-block",
  padding: "12px 18px",
  borderRadius: "10px",
  backgroundColor: "#7c3aed",
  color: "#ffffff",
  textDecoration: "none",
  fontWeight: 700,
  marginTop: "16px",
  marginBottom: "20px",
};

const disclaimerStyle = {
  backgroundColor: "#fef3c7",
  border: "1px solid #f59e0b",
  borderLeft: "6px solid #d97706",
  borderRadius: "12px",
  padding: "16px",
  marginTop: "20px",
  marginBottom: "30px",
  color: "#78350f",
};