export default function GameLauncherPage() {
  return (
    <div>
      <h1>Game Launcher</h1>

      <p style={descriptionStyle}>
        A browser-based game launcher that brings together a collection of games for CloudOps Command Center
      </p>

      <div style={gameShellStyle}>
        <div style={gameCanvasPlaceholderStyle}>
          Game canvas coming next
        </div>
      </div>
    </div>
  );
}

const descriptionStyle = {
  color: "#d1d5db",
  marginBottom: "24px",
};

const gameShellStyle = {
  backgroundColor: "#020617",
  border: "1px solid #374151",
  borderRadius: "16px",
  padding: "20px",
};

const gameCanvasPlaceholderStyle = {
  height: "520px",
  borderRadius: "12px",
  border: "1px dashed #64748b",
  color: "#94a3b8",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  fontSize: "22px",
  fontWeight: 700,
};