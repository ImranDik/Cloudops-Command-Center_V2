export default function Jumper3Dpage() {
  return (
    <div>
      <h1>Jumper 3D</h1>

      <p style={descriptionStyle}>
        A browser-based top-down parkour 3D platformer that will later connect to GameOps.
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