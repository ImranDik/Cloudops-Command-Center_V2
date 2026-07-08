import { apiGet } from "./client";

export interface DashboardStats {
  apiHealth: "healthy" | "down";
  databaseHealth: "healthy" | "down";
  totalUsers: number;
  totalDeployments: number;
  openIncidents: number;
  recentActivity: string[];
}

export function getDashboardStats() {
  return apiGet<DashboardStats>("/dashboard");
}