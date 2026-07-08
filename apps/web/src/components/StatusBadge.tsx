type StatusBadgeProps = {
  status: string;
};

export default function StatusBadge({ status }: StatusBadgeProps) {
  const getColor = () => {
    switch (status.toLowerCase()) {
      case "success":
      case "healthy":
      case "resolved":
        return "#2ecc71";

      case "running":
      case "investigating":
        return "#3498db";

      case "failed":
      case "critical":
        return "#e74c3c";

      case "high":
        return "#e67e22";

      case "medium":
        return "#f1c40f";

      case "low":
      case "open":
        return "#95a5a6";

      default:
        return "#7f8c8d";
    }
  };

  return (
    <span
      style={{
        backgroundColor: getColor(),
        color: "white",
        padding: "6px 12px",
        borderRadius: "20px",
        fontSize: "0.85rem",
        fontWeight: "bold",
        textTransform: "capitalize",
        display: "inline-block",
      }}
    >
      {status}
    </span>
  );
}