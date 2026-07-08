import { useEffect, useState } from "react";
import {
  deleteDeployment,
  getDeployments,
  triggerDeployment,
  updateDeployment,
} from "../api/deploymentsApi";
import type {
  Deployment,
  DeploymentEnvironment,
  DeploymentStatus,
} from "../api/deploymentsApi";
import StatusBadge from "../components/StatusBadge";

type FilterValue = "all" | DeploymentEnvironment;

export default function DeploymentsPage() {
  const [deployments, setDeployments] = useState<Deployment[]>([]);
  const [environmentFilter, setEnvironmentFilter] =
    useState<FilterValue>("all");
  const [loading, setLoading] = useState(true);
  const [editingDeployment, setEditingDeployment] =
    useState<Deployment | null>(null);

  async function loadDeployments() {
    setLoading(true);
    const data = await getDeployments();
    setDeployments(data);
    setLoading(false);
  }

  async function handleTriggerDeployment() {
    const environment =
      environmentFilter === "all" ? "staging" : environmentFilter;

    const newDeployment = await triggerDeployment(environment);
    setDeployments((current) => [newDeployment, ...current]);
  }

  async function handleEndDeployment(deployment: Deployment) {
    const updated = await updateDeployment(deployment.id, {
      status: "stopped",
    });

    if (updated) {
      setDeployments((current) =>
        current.map((item) => (item.id === updated.id ? updated : item))
      );
    }
  }

  async function handleStartDeployment(deployment: Deployment) {
    const updated = await updateDeployment(deployment.id, {
      status: "running",
      deployedAt: new Date().toLocaleString(),
    });

    if (updated) {
      setDeployments((current) =>
        current.map((item) => (item.id === updated.id ? updated : item))
      );
    }
  }

  async function handleDeleteDeployment(id: number) {
    const confirmed = window.confirm(
      "Are you sure you want to delete this deployment?"
    );

    if (!confirmed) return;

    await deleteDeployment(id);

    setDeployments((current) =>
      current.filter((deployment) => deployment.id !== id)
    );

    setEditingDeployment(null);
  }

  async function handleSaveDeployment(updatedDeployment: Deployment) {
    const updated = await updateDeployment(updatedDeployment.id, {
      name: updatedDeployment.name,
      description: updatedDeployment.description,
      status: updatedDeployment.status,
      deployedBy: updatedDeployment.deployedBy,
      deployedByRole: updatedDeployment.deployedByRole,
    });

    if (updated) {
      setDeployments((current) =>
        current.map((deployment) =>
          deployment.id === updated.id ? updated : deployment
        )
      );
    }

    setEditingDeployment(null);
  }

  useEffect(() => {
    loadDeployments();
  }, []);

  const filteredDeployments =
    environmentFilter === "all"
      ? deployments
      : deployments.filter(
          (deployment) => deployment.environment === environmentFilter
        );

  if (loading) {
    return <h2>Loading deployments...</h2>;
  }

  return (
    <div>
      <h1>Deployments</h1>

      <p style={pageDescriptionStyle}>
        Manage deployment history, control running releases, restart stopped
        deployments, edit ownership details, and remove old deployment records.
      </p>

      <div style={toolbarStyle}>
        <select
          value={environmentFilter}
          onChange={(event) =>
            setEnvironmentFilter(event.target.value as FilterValue)
          }
          style={selectStyle}
        >
          <option value="all">All environments</option>
          <option value="dev">Dev</option>
          <option value="staging">Staging</option>
          <option value="production">Production</option>
        </select>

        <button style={primaryButtonStyle} onClick={handleTriggerDeployment}>
          Trigger Mock Deployment
        </button>
      </div>

      <div style={cardsGridStyle}>
        {filteredDeployments.map((deployment) => (
          <div key={deployment.id} style={deploymentCardStyle}>
            <div style={cardHeaderStyle}>
              <div>
                <h2 style={cardTitleStyle}>{deployment.name}</h2>
                <p style={cardDescriptionStyle}>{deployment.description}</p>
              </div>

              <StatusBadge status={deployment.status} />
            </div>

            <div style={detailsGridStyle}>
              <DeploymentDetail label="Environment" value={deployment.environment} />
              <DeploymentDetail label="Version" value={deployment.version} />
              <DeploymentDetail label="Deployed By" value={deployment.deployedBy} />
              <DeploymentDetail label="Role" value={deployment.deployedByRole} />
              <DeploymentDetail label="Deployed At" value={deployment.deployedAt} />
            </div>

            <div style={actionsStyle}>
              {deployment.status === "running" ? (
                <button
                  style={dangerButtonStyle}
                  onClick={() => handleEndDeployment(deployment)}
                >
                  End Deployment
                </button>
              ) : deployment.status === "stopped" ? (
                <button
                  style={successButtonStyle}
                  onClick={() => handleStartDeployment(deployment)}
                >
                  Start Deployment
                </button>
              ) : (
                <button
                  style={editButtonStyle}
                  onClick={() => setEditingDeployment(deployment)}
                >       
                  Edit Status
                </button>
              )}
              
              <button
                style={secondaryButtonStyle}
                onClick={() => setEditingDeployment(deployment)}
              >
                Edit Status
              </button>

              <button
                style={deleteButtonStyle}
                onClick={() => handleDeleteDeployment(deployment.id)}
              >
                Delete
              </button>
            </div>
          </div>
        ))}
      </div>

      {editingDeployment && (
        <EditDeploymentModal
          deployment={editingDeployment}
          onClose={() => setEditingDeployment(null)}
          onSave={handleSaveDeployment}
          onDelete={handleDeleteDeployment}
        />
      )}
    </div>
  );
}

function DeploymentDetail({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div>
      <span style={detailLabelStyle}>{label}</span>
      <strong style={detailValueStyle}>{value}</strong>
    </div>
  );
}

function EditDeploymentModal({
  deployment,
  onClose,
  onSave,
  onDelete,
}: {
  deployment: Deployment;
  onClose: () => void;
  onSave: (deployment: Deployment) => void;
  onDelete: (id: number) => void;
}) {
  const [name, setName] = useState(deployment.name);
  const [description, setDescription] = useState(deployment.description);
  const [status, setStatus] = useState<DeploymentStatus>(deployment.status);
  const [deployedBy, setDeployedBy] = useState(deployment.deployedBy);
  const [deployedByRole, setDeployedByRole] = useState(
    deployment.deployedByRole
  );

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();

    onSave({
      ...deployment,
      name,
      description,
      status,
      deployedBy,
      deployedByRole,
    });
  }

  return (
    <div style={modalOverlayStyle}>
      <div style={modalStyle}>
        <div style={modalHeaderStyle}>
          <h2>Edit Deployment</h2>
          <button style={closeButtonStyle} onClick={onClose}>
            ×
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <label style={labelStyle}>
            Deployment Name
            <input
              style={inputStyle}
              value={name}
              onChange={(event) => setName(event.target.value)}
            />
          </label>

          <label style={labelStyle}>
            Description
            <textarea
              style={textareaStyle}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
            />
          </label>

          <label style={labelStyle}>
            Status
            <select
              style={inputStyle}
              value={status}
              onChange={(event) =>
                setStatus(event.target.value as DeploymentStatus)
              }
            >
              <option value="queued">Queued</option>
              <option value="running">Running</option>
              <option value="success">Success</option>
              <option value="failed">Failed</option>
              <option value="stopped">Stopped</option>
            </select>
          </label>

          <label style={labelStyle}>
            Deployed By
            <input
              style={inputStyle}
              value={deployedBy}
              onChange={(event) => setDeployedBy(event.target.value)}
            />
          </label>

          <label style={labelStyle}>
            Person Role
            <input
              style={inputStyle}
              value={deployedByRole}
              onChange={(event) => setDeployedByRole(event.target.value)}
            />
          </label>

          <div style={modalActionsStyle}>
            <button type="button" style={deleteButtonStyle} onClick={() => onDelete(deployment.id)}>
              Delete Deployment
            </button>

            <div style={{ display: "flex", gap: "10px" }}>
              <button type="button" style={secondaryButtonStyle} onClick={onClose}>
                Cancel
              </button>

              <button type="submit" style={primaryButtonStyle}>
                Save Changes
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}

const pageDescriptionStyle = {
  color: "#d1d5db",
  maxWidth: "850px",
};

const toolbarStyle = {
  display: "flex",
  gap: "12px",
  alignItems: "center",
  marginTop: "20px",
  marginBottom: "20px",
};

const selectStyle = {
  padding: "10px",
  borderRadius: "8px",
  border: "1px solid #4b5563",
  backgroundColor: "#111827",
  color: "#ffffff",
};

const cardsGridStyle = {
  display: "grid",
  gridTemplateColumns: "repeat(auto-fit, minmax(360px, 1fr))",
  gap: "20px",
};

const deploymentCardStyle = {
  border: "1px solid #374151",
  borderRadius: "14px",
  padding: "20px",
  backgroundColor: "#111827",
  color: "#ffffff",
  boxShadow: "0 8px 20px rgba(0,0,0,0.45)",
};

const cardHeaderStyle = {
  display: "flex",
  justifyContent: "space-between",
  gap: "16px",
};

const cardTitleStyle = {
  margin: "0 0 8px 0",
  color: "#ffffff",
};

const cardDescriptionStyle = {
  margin: 0,
  color: "#d1d5db",
};

const detailsGridStyle = {
  display: "grid",
  gridTemplateColumns: "1fr 1fr",
  gap: "14px",
  marginTop: "18px",
};

const detailLabelStyle = {
  display: "block",
  fontSize: "12px",
  color: "#9ca3af",
  marginBottom: "4px",
};

const detailValueStyle = {
  display: "block",
  fontSize: "14px",
  color: "#ffffff",
  fontWeight: 600,
};

const actionsStyle = {
  display: "flex",
  flexWrap: "wrap" as const,
  gap: "10px",
  marginTop: "20px",
};

const primaryButtonStyle = {
  padding: "10px 14px",
  borderRadius: "8px",
  border: "none",
  backgroundColor: "#2563eb",
  color: "#ffffff",
  fontWeight: 600,
  cursor: "pointer",
};

const secondaryButtonStyle = {
  padding: "10px 14px",
  borderRadius: "8px",
  border: "1px solid #4b5563",
  backgroundColor: "#1f2937",
  color: "#ffffff",
  fontWeight: 600,
  cursor: "pointer",
};

const editButtonStyle = {
  padding: "10px 14px",
  borderRadius: "8px",
  border: "none",
  backgroundColor: "#22c55e",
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
  fontWeight: 600,
  cursor: "pointer",
};

const dangerButtonStyle = {
  padding: "10px 14px",
  borderRadius: "8px",
  border: "none",
  backgroundColor: "#f97316",
  color: "#ffffff",
  fontWeight: 600,
  cursor: "pointer",
};

const deleteButtonStyle = {
  padding: "10px 14px",
  borderRadius: "8px",
  border: "none",
  backgroundColor: "#dc2626",
  color: "#ffffff",
  fontWeight: 600,
  cursor: "pointer",
};

const modalOverlayStyle = {
  position: "fixed" as const,
  top: 0,
  left: 0,
  right: 0,
  bottom: 0,
  backgroundColor: "rgba(0,0,0,0.65)",
  display: "flex",
  alignItems: "flex-start",
  justifyContent: "center",
  zIndex: 1000,
  overflowY: "auto" as const,
  padding: "40px 20px",
};

const modalStyle = {
  width: "520px",
  maxWidth: "90vw",
  maxHeight: "90vh",
  overflowY: "auto" as const,
  backgroundColor: "#111827",
  color: "#ffffff",
  borderRadius: "16px",
  padding: "24px",
  border: "1px solid #374151",
  boxShadow: "0 20px 50px rgba(0,0,0,0.5)",
};

const modalHeaderStyle = {
  display: "flex",
  justifyContent: "space-between",
  alignItems: "center",
  color: "#ffffff",
};

const closeButtonStyle = {
  border: "none",
  background: "transparent",
  color: "#ffffff",
  fontSize: "28px",
  cursor: "pointer",
};

const labelStyle = {
  display: "block",
  marginTop: "14px",
  fontWeight: 600,
  color: "#ffffff",
};

const inputStyle = {
  width: "100%",
  marginTop: "6px",
  padding: "10px",
  borderRadius: "8px",
  border: "1px solid #4b5563",
  backgroundColor: "#020617",
  color: "#ffffff",
};

const textareaStyle = {
  width: "100%",
  marginTop: "6px",
  padding: "10px",
  minHeight: "90px",
  borderRadius: "8px",
  border: "1px solid #4b5563",
  backgroundColor: "#020617",
  color: "#ffffff",
};

const modalActionsStyle = {
  display: "flex",
  justifyContent: "space-between",
  gap: "12px",
  marginTop: "22px",
};