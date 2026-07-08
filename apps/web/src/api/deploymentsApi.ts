export type DeploymentStatus =
  | "success"
  | "running"
  | "failed"
  | "stopped"
  | "queued";

export type DeploymentEnvironment = "dev" | "staging" | "production";

export type Deployment = {
  id: number;
  name: string;
  description: string;
  environment: DeploymentEnvironment;
  version: string;
  status: DeploymentStatus;
  deployedBy: string;
  deployedByRole: string;
  deployedAt: string;
};

let mockDeployments: Deployment[] = [
  {
    id: 1,
    name: "cloudops-api",
    description: "Main backend API deployment for dashboard data.",
    environment: "production",
    version: "v1.4.2",
    status: "success",
    deployedBy: "Imran",
    deployedByRole: "Cloud Administrator",
    deployedAt: "2026-07-08 09:30",
  },
  {
    id: 2,
    name: "cloudops-web",
    description: "Frontend web console deployment currently rolling out.",
    environment: "staging",
    version: "v1.4.3-rc1",
    status: "running",
    deployedBy: "Aisha",
    deployedByRole: "Frontend Engineer",
    deployedAt: "2026-07-08 10:15",
  },
  {
    id: 3,
    name: "worker-service",
    description: "Background job worker deployment for async tasks.",
    environment: "dev",
    version: "v1.3.9",
    status: "stopped",
    deployedBy: "Omar",
    deployedByRole: "DevOps Engineer",
    deployedAt: "2026-07-07 16:45",
  },
];

export async function getDeployments(): Promise<Deployment[]> {
  return Promise.resolve(mockDeployments);
}

export async function triggerDeployment(
  environment: DeploymentEnvironment = "staging"
): Promise<Deployment> {
  const newDeployment: Deployment = {
    id: Date.now(),
    name: "cloudops-web",
    description: "New mock deployment triggered from the admin console.",
    environment,
    version: `v1.${Math.floor(Math.random() * 10)}.${Math.floor(
      Math.random() * 10
    )}`,
    status: "running",
    deployedBy: "Imran",
    deployedByRole: "Cloud Administrator",
    deployedAt: new Date().toLocaleString(),
  };

  mockDeployments = [newDeployment, ...mockDeployments];

  return Promise.resolve(newDeployment);
}

export async function updateDeployment(
  id: number,
  updates: Partial<Deployment>
): Promise<Deployment | null> {
  mockDeployments = mockDeployments.map((deployment) =>
    deployment.id === id ? { ...deployment, ...updates } : deployment
  );

  return mockDeployments.find((deployment) => deployment.id === id) ?? null;
}

export async function deleteDeployment(id: number): Promise<void> {
  mockDeployments = mockDeployments.filter(
    (deployment) => deployment.id !== id
  );
}