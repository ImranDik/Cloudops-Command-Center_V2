export interface DashboardStats {
  apiHealth: "healthy" | "down";
  databaseHealth: "healthy" | "down";
  totalUsers: number;
  totalDeployments: number;
  openIncidents: number;
  recentActivity: string[];
}

export async function getDashboardStats(): Promise<DashboardStats> {
  return {
    apiHealth: "healthy",
    databaseHealth: "healthy",
    totalUsers: 1,
    totalDeployments: 3,
    openIncidents: 0,
    recentActivity: [
      "API health check passed",
      "Database connected successfully",
      "Mock deployment history loaded",
    ],
  };
}