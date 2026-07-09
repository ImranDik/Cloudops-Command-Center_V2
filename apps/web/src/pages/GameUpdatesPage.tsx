import { useEffect, useState } from "react";
import {
  completeRollout,
  getGameUpdates,
  pauseRollout,
  resumeRollout,
  rollbackUpdate,
  startRollout,
  tickGameUpdates,
} from "../api/gameUpdatesApi";
import type {
  GameUpdate,
  GameUpdateStatus,
} from "../api/gameUpdatesApi";

export default function GameUpdatesPage() {
  const [updates, setUpdates] = useState<GameUpdate[]>([]);

  useEffect(() => {
    async function loadUpdates() {
      const data = await getGameUpdates();
      setUpdates(data);
    }

    async function refreshUpdates() {
      const data = await tickGameUpdates();
      setUpdates(data);
    }

    loadUpdates();

    const interval = window.setInterval(refreshUpdates, 3000);

    return () => window.clearInterval(interval);
  }, []);

  function replaceUpdate(updated: GameUpdate) {
    setUpdates((current) =>
      current.map((item) => (item.id === updated.id ? updated : item))
    );
  }

  async function handleStart(update: GameUpdate) {
    const updated = await startRollout(update.id);
    if (updated) replaceUpdate(updated);
  }

  async function handlePause(update: GameUpdate) {
    const updated = await pauseRollout(update.id);
    if (updated) replaceUpdate(updated);
  }

  async function handleResume(update: GameUpdate) {
    const updated = await resumeRollout(update.id);
    if (updated) replaceUpdate(updated);
  }

  async function handleComplete(update: GameUpdate) {
    const updated = await completeRollout(update.id);
    if (updated) replaceUpdate(updated);
  }

  async function handleRollback(update: GameUpdate) {
    const confirmed = window.confirm(
      `Rollback ${update.version}? This will stop the rollout and return progress to 0%.`
    );

    if (!confirmed) return;

    const updated = await rollbackUpdate(update.id);
    if (updated) replaceUpdate(updated);
  }

  return (
    <div>
      <h1>Game Updates</h1>

      <p style={descriptionStyle}>
        Manage game patches, rollout progress, release notes, and rollback actions.
      </p>

      <div style={updatesGridStyle}>
        {updates.map((update) => (
          <div key={update.id} style={updateCardStyle}>
            <div style={cardHeaderStyle}>
              <div>
                <h2>{update.title}</h2>
                <p style={mutedTextStyle}>{update.version}</p>
              </div>

              <span style={getStatusStyle(update.status)}>
                {update.status.toUpperCase()}
              </span>
            </div>

            <p style={notesStyle}>{update.releaseNotes}</p>

            <div style={detailsGridStyle}>
              <UpdateDetail label="Environment" value={update.environment} />
              <UpdateDetail label="Created By" value={update.createdBy} />
              <UpdateDetail label="Created At" value={update.createdAt} />
              <UpdateDetail label="Progress" value={`${update.progress}%`} />
            </div>

            <div style={progressOuterStyle}>
              <div
                style={{
                  ...progressInnerStyle,
                  width: `${update.progress}%`,
                }}
              />
            </div>

            <div style={buttonRowStyle}>
              {update.status === "draft" || update.status === "rolled-back" ? (
                <button style={primaryButtonStyle} onClick={() => handleStart(update)}>
                  Start Rollout
                </button>
              ) : null}

              {update.status === "rolling-out" ? (
                <button style={warningButtonStyle} onClick={() => handlePause(update)}>
                  Pause
                </button>
              ) : null}

              {update.status === "paused" ? (
                <button style={primaryButtonStyle} onClick={() => handleResume(update)}>
                  Resume
                </button>
              ) : null}

              {update.status === "rolling-out" || update.status === "paused" ? (
                <button style={successButtonStyle} onClick={() => handleComplete(update)}>
                  Complete
                </button>
              ) : null}

              {update.status !== "rolled-back" ? (
                <button style={dangerButtonStyle} onClick={() => handleRollback(update)}>
                  Rollback
                </button>
              ) : null}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function UpdateDetail({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <span style={detailLabelStyle}>{label}</span>
      <strong style={detailValueStyle}>{value}</strong>
    </div>
  );
}

function getStatusStyle(status: GameUpdateStatus) {
  const base = {
    padding: "6px 10px",
    borderRadius: "999px",
    fontSize: "12px",
    fontWeight: 700,
  };

  if (status === "completed") {
    return { ...base, backgroundColor: "#14532d", color: "#86efac" };
  }

  if (status === "rolling-out") {
    return { ...base, backgroundColor: "#1e3a8a", color: "#93c5fd" };
  }

  if (status === "paused") {
    return { ...base, backgroundColor: "#78350f", color: "#fcd34d" };
  }

  if (status === "rolled-back") {
    return { ...base, backgroundColor: "#7f1d1d", color: "#fecaca" };
  }

  return { ...base, backgroundColor: "#374151", color: "#d1d5db" };
}

const descriptionStyle = {
  color: "#d1d5db",
  marginBottom: "24px",
};

const updatesGridStyle = {
  display: "grid",
  gridTemplateColumns: "repeat(auto-fit, minmax(380px, 1fr))",
  gap: "20px",
};

const updateCardStyle = {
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

const notesStyle = {
  color: "#d1d5db",
  marginTop: "16px",
};

const detailsGridStyle = {
  display: "grid",
  gridTemplateColumns: "repeat(2, 1fr)",
  gap: "14px",
  marginTop: "20px",
};

const detailLabelStyle = {
  display: "block",
  color: "#9ca3af",
  fontSize: "12px",
  marginBottom: "4px",
};

const detailValueStyle = {
  color: "#ffffff",
  fontSize: "16px",
};

const progressOuterStyle = {
  width: "100%",
  height: "12px",
  backgroundColor: "#1f2937",
  borderRadius: "999px",
  overflow: "hidden",
  marginTop: "22px",
};

const progressInnerStyle = {
  height: "100%",
  backgroundColor: "#22c55e",
  borderRadius: "999px",
  transition: "width 0.3s ease",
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

const warningButtonStyle = {
  padding: "10px 14px",
  borderRadius: "8px",
  border: "none",
  backgroundColor: "#f59e0b",
  color: "#000000",
  fontWeight: 700,
  cursor: "pointer",
};

const successButtonStyle = {
  padding: "10px 14px",
  borderRadius: "8px",
  border: "none",
  backgroundColor: "#16a34a",
  color: "#ffffff",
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