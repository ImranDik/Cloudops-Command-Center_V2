import { useEffect, useState } from "react";
import { getGameOpsStats } from "../api/gameOpsApi";
import type { GameOpsStats } from "../api/gameOpsApi";
import { Link } from "react-router-dom";

export default function GameOpsPage() {
  const [stats, setStats] = useState<GameOpsStats | null>(null);

  useEffect(() => {
    async function loadStats() {
      const data = await getGameOpsStats();
      setStats(data);
    }

    loadStats();

    const interval = window.setInterval(loadStats, 5000);

    return () => window.clearInterval(interval);
  }, []);

  if (!stats) {
    return <h2>Loading GameOps...</h2>;
  }

  return (
    <div>
      <h1>GameOps Command Center</h1>

      <p style={descriptionStyle}>
        Live operations dashboard for managing a multiplayer game in production.
      </p>

      <div style={cardGridStyle}>
        <MetricCard title="Live Players" value={stats.livePlayers.toLocaleString()} />
        <MetricCard title="Active Matches" value={stats.activeMatches.toLocaleString()} />
        <MetricCard title="Server Regions" value={stats.regions.join(" / ")} />

        <div style={cardStyle}>
          <h2>Game Status</h2>
          <p
            style={{
              ...metricStyle,
              color:
                stats.gameStatus === "online"
                  ? "#22c55e"
                  : stats.gameStatus === "degraded"
                  ? "#f59e0b"
                  : "#ef4444",
            }}
          >
            {stats.gameStatus.charAt(0).toUpperCase() + stats.gameStatus.slice(1)}
          </p>
        </div>
      </div>

      <section style={sectionStyle}>
        <h2>Live Operations</h2>

        <div style={cardGridStyle}>
          <MetricCard title="Current Season" value="Season 4: Galactic Wars" />
          <MetricCard title="Current Event" value="Double XP Weekend" />
          <MetricCard title="Next Maintenance" value="2 days 4 hours" />
          <MetricCard title="Patch Version" value="v2.4.1" />
        </div>
      </section>

      <section style={sectionStyle}>
        <h2>Quick Actions</h2>

        <div style={quickActionGridStyle}>
          <Link to="/gameops/servers" style={quickActionLinkStyle}>
            Server Manager
          </Link>
          
          <button style={quickActionStyle}>Player Reports</button>
          <button style={quickActionStyle}>Matchmaking</button>
          <Link to="/gameops/updates" style={quickActionLinkStyle}>
            Game Updates
          </Link>
          <button style={quickActionStyle}>Anti-Cheat</button>
          <button style={quickActionStyle}>Analytics</button>
        </div>
      </section>

      <section style={sectionStyle}>
        <h2>Recent Activity</h2>

        <div style={activityPanelStyle}>
          <p>Player peak reached 13,112 concurrent users.</p>
          <p>Patch v2.4.1 deployed to staging.</p>
          <p>EU matchmaking latency returned to normal.</p>
          <p>Double XP Weekend event activated.</p>
        </div>
      </section>
    </div>
  );
}

function MetricCard({ title, value }: { title: string; value: string }) {
  return (
    <div style={cardStyle}>
      <h2>{title}</h2>
      <p style={metricStyle}>{value}</p>
    </div>
  );
}

const descriptionStyle = {
  color: "#d1d5db",
  marginBottom: "24px",
};

const cardGridStyle = {
  display: "grid",
  gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
  gap: "20px",
  marginTop: "24px",
};

const cardStyle = {
  backgroundColor: "#111827",
  color: "#ffffff",
  border: "1px solid #374151",
  borderRadius: "16px",
  padding: "24px",
  boxShadow: "0 8px 20px rgba(0,0,0,0.35)",
};

const metricStyle = {
  fontSize: "28px",
  fontWeight: 700,
};

const sectionStyle = {
  marginTop: "36px",
};

const quickActionGridStyle = {
  display: "grid",
  gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
  gap: "14px",
  marginTop: "16px",
};

const quickActionStyle = {
  padding: "16px",
  borderRadius: "12px",
  border: "1px solid #4b5563",
  backgroundColor: "#1f2937",
  color: "#ffffff",
  fontWeight: 700,
  cursor: "pointer",
};

const activityPanelStyle = {
  backgroundColor: "#111827",
  color: "#d1d5db",
  border: "1px solid #374151",
  borderRadius: "16px",
  padding: "20px",
};

const quickActionLinkStyle = {
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  padding: "16px",
  borderRadius: "12px",
  border: "1px solid #4b5563",
  backgroundColor: "#1f2937",
  color: "#ffffff",
  fontWeight: 700,
  textDecoration: "none",
  cursor: "pointer",
};