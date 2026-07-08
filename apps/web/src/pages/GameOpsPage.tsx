import { useEffect, useState } from "react";
import { getGameOpsStats } from "../api/gameOpsApi";
import type { GameOpsStats } from "../api/gameOpsApi";

export default function GameOpsPage() {
  const [stats, setStats] = useState<GameOpsStats | null>(null);

  useEffect(() => {
    async function loadStats() {
      const data = await getGameOpsStats();
      setStats(data);
    }

    loadStats();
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
        <div style={cardStyle}>
          <h2>Live Players</h2>
          <p style={metricStyle}>
            {stats.livePlayers.toLocaleString()}
          </p>
        </div>

        <div style={cardStyle}>
          <h2>Active Matches</h2>
          <p style={metricStyle}>
            {stats.activeMatches.toLocaleString()}
          </p>
        </div>

        <div style={cardStyle}>
          <h2>Server Regions</h2>
          <p style={metricStyle}>
            {stats.regions.join(" / ")}
          </p>
        </div>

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
            {stats.gameStatus.charAt(0).toUpperCase() +
              stats.gameStatus.slice(1)}
          </p>
        </div>
      </div>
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