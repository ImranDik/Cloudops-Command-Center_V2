export type DeploymentStatus = "success" | "failed" | "running";
export type DeploymentEnvironment = "dev" | "staging" | "production";

export interface Deployment {
  id: number;
  version: string;
  environment: DeploymentEnvironment;
  status: DeploymentStatus;
  triggeredBy: string;
  createdAt: string;
}

let deployments: Deployment[] = [
  {
    id: 1,
    version: "v1.0.0",
    environment: "dev",
    status: "success",
    triggeredBy: "admin",
    createdAt: "2026-07-08 09:00",
  },
  {
    id: 2,
    version: "v1.0.1",
    environment: "staging",
    status: "running",
    triggeredBy: "admin",
    createdAt: "2026-07-08 09:15",
  },
  {
    id: 3,
    version: "v0.9.9",
    environment: "production",
    status: "failed",
    triggeredBy: "system",
    createdAt: "2026-07-07 18:30",
  },
];

export async function getDeployments() {
  return deployments;
}

export async function triggerDeployment(
  environment: DeploymentEnvironment
) {
  const newDeployment: Deployment = {
    id: Date.now(),
    version: `v1.0.${deployments.length + 1}`,
    environment,
    status: "running",
    triggeredBy: "admin",
    createdAt: new Date().toLocaleString(),
  };

  deployments = [newDeployment, ...deployments];

  return newDeployment;
}