import { useEffect, useState } from "react";
import {
  drainServer,
  getGameServers,
  maintenanceServer,
  restartServer,
  shutdownServer,
  tickServers,
} from "../api/gameServersApi";

import type {
  GameServer,
  GameServerStatus,
} from "../api/gameServersApi";

export default function GameServersPage() {
  const [servers, setServers] = useState<GameServer[]>([]);

  useEffect(() => {
    async function loadServers() {
      const data = await getGameServers();
      setServers(data);
    }

    async function refreshMetrics() {
      const data = await tickServers();
      setServers(data);
    }

    loadServers();

    const interval = window.setInterval(refreshMetrics, 3000);

    return () => {
      window.clearInterval(interval);
    };
  }, []);

  function replaceServer(updated: GameServer) {
    setServers((current) =>
      current.map((server) =>
        server.id === updated.id ? updated : server
      )
    );
  }

  async function handleRestart(server: GameServer) {
    const updated = await restartServer(server.id);

    if (updated) {
      replaceServer(updated);
    }
  }

  async function handleMaintenance(server: GameServer) {
    const updated = await maintenanceServer(server.id);

    if (updated) {
      replaceServer(updated);
    }
  }

  async function handleDrain(server: GameServer) {
    const updated = await drainServer(server.id);

    if (updated) {
      replaceServer(updated);
    }
  }

  async function handleShutdown(server: GameServer) {
    const confirmed = window.confirm(
      `Shutdown ${server.name}? This will disconnect all players on this server.`
    );

    if (!confirmed) return;

    const updated = await shutdownServer(server.id);

    if (updated) {
      replaceServer(updated);
    }
  }

  return (
    <div>
      <h1>Game Server Manager</h1>

      <p style={descriptionStyle}>
        Monitor and control live multiplayer game servers across production regions.
      </p>

      <div style={serverGridStyle}>
        {servers.map((server) => (
          <div key={server.id} style={serverCardStyle}>
            <div style={cardHeaderStyle}>
              <div>
                <h2>{server.name}</h2>
                <p style={mutedTextStyle}>{server.region} Region</p>
              </div>

              <span style={getStatusStyle(server.status)}>
                {server.status.toUpperCase()}
              </span>
            </div>

            <div style={statsGridStyle}>
              <ServerStat
                label="Players"
                value={server.playersOnline.toLocaleString()}
              />
              <ServerStat
                label="Matches"
                value={server.activeMatches.toString()}
              />
              <ServerStat label="CPU" value={`${server.cpuUsage}%`} />
              <ServerStat label="Memory" value={`${server.memoryUsage}%`} />
              <ServerStat label="Version" value={server.version} />
            </div>

            <div style={buttonRowStyle}>
              <button
                style={primaryButtonStyle}
                onClick={() => handleRestart(server)}
              >
                Restart
              </button>

              <button
                style={warningButtonStyle}
                onClick={() => handleMaintenance(server)}
              >
                Maintenance
              </button>

              <button
                style={secondaryButtonStyle}
                onClick={() => handleDrain(server)}
              >
                Drain
              </button>

              <button
                style={dangerButtonStyle}
                onClick={() => handleShutdown(server)}
              >
                Shutdown
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function ServerStat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <span style={statLabelStyle}>{label}</span>
      <strong style={statValueStyle}>{value}</strong>
    </div>
  );
}

function getStatusStyle(status: GameServerStatus) {
  const base = {
    padding: "6px 10px",
    borderRadius: "999px",
    fontSize: "12px",
    fontWeight: 700,
  };

  if (status === "online") {
    return { ...base, backgroundColor: "#14532d", color: "#86efac" };
  }

  if (status === "degraded") {
    return { ...base, backgroundColor: "#78350f", color: "#fcd34d" };
  }

  if (status === "maintenance") {
    return { ...base, backgroundColor: "#1e3a8a", color: "#93c5fd" };
  }

  return { ...base, backgroundColor: "#7f1d1d", color: "#fecaca" };
}

const descriptionStyle = {
  color: "#d1d5db",
  marginBottom: "24px",
};

const serverGridStyle = {
  display: "grid",
  gridTemplateColumns: "repeat(auto-fit, minmax(360px, 1fr))",
  gap: "20px",
};

const serverCardStyle = {
  backgroundColor: "#111827",
  color: "#ffffff",
  border: "1px solid #374151",
  borderRadius: "16px",
  padding: "24px",
  boxShadow: "0 8px 20px rgba(0,0,0,0.35)",
};

const cardHeaderStyle = {
  display: "flex",
  justifyContent: "space-between",
  gap: "16px",
};

const mutedTextStyle = {
  color: "#9ca3af",
};

const statsGridStyle = {
  display: "grid",
  gridTemplateColumns: "repeat(2, 1fr)",
  gap: "14px",
  marginTop: "20px",
};

const statLabelStyle = {
  display: "block",
  color: "#9ca3af",
  fontSize: "12px",
  marginBottom: "4px",
};

const statValueStyle = {
  color: "#ffffff",
  fontSize: "16px",
};

const buttonRowStyle = {
  display: "flex",
  flexWrap: "wrap" as const,
  gap: "10px",
  marginTop: "22px",
};

const primaryButtonStyle = {
  padding: "10px 14px",
  borderRadius: "8px",
  border: "none",
  backgroundColor: "#2563eb",
  color: "#ffffff",
  fontWeight: 700,
  cursor: "pointer",
};

const secondaryButtonStyle = {
  padding: "10px 14px",
  borderRadius: "8px",
  border: "1px solid #4b5563",
  backgroundColor: "#1f2937",
  color: "#ffffff",
  fontWeight: 700,
  cursor: "pointer",
};

const warningButtonStyle = {
  padding: "10px 14px",
  borderRadius: "8px",
  border: "none",
  backgroundColor: "#f59e0b",
  color: "#000000",
  fontWeight: 700,
  cursor: "pointer",
};

const dangerButtonStyle = {
  padding: "10px 14px",
  borderRadius: "8px",
  border: "none",
  backgroundColor: "#dc2626",
  color: "#ffffff",
  fontWeight: 700,
  cursor: "pointer",
};