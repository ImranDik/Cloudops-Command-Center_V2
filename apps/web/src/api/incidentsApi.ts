export type IncidentStatus = "open" | "investigating" | "resolved";
export type IncidentPriority = "low" | "medium" | "high" | "critical";

export interface Incident {
  id: number;
  title: string;
  service: string;
  status: IncidentStatus;
  priority: IncidentPriority;
  createdAt: string;
}

let incidents: Incident[] = [
  {
    id: 1,
    title: "API latency spike",
    service: "Backend API",
    status: "investigating",
    priority: "high",
    createdAt: "2026-07-08 09:20",
  },
  {
    id: 2,
    title: "Database connection warnings",
    service: "PostgreSQL",
    status: "open",
    priority: "medium",
    createdAt: "2026-07-08 08:45",
  },
  {
    id: 3,
    title: "Frontend build issue",
    service: "Web App",
    status: "resolved",
    priority: "low",
    createdAt: "2026-07-07 17:10",
  },
];

export async function getIncidents() {
  return incidents;
}

export async function createIncident(
  incident: Omit<Incident, "id" | "status" | "createdAt">
) {
  const newIncident: Incident = {
    id: Date.now(),
    ...incident,
    status: "open",
    createdAt: new Date().toLocaleString(),
  };

  incidents = [newIncident, ...incidents];

  return newIncident;
}

export async function updateIncidentStatus(
  id: number,
  status: IncidentStatus
) {
  incidents = incidents.map((incident) =>
    incident.id === id ? { ...incident, status } : incident
  );

  return incidents.find((incident) => incident.id === id);
}