export const APP_ROLES = ["user", "admin", "viewer", "engineer"] as const;

export type AppRole = (typeof APP_ROLES)[number];

export const ROLE_LABELS: Record<AppRole, string> = {
  user: "User",
  admin: "Admin",
  viewer: "Viewer",
  engineer: "Engineer",
};

export const ROLE_DESCRIPTIONS: Record<AppRole, string> = {
  user: "Create and manage your own tickets and reports.",
  admin: "Full access to users, tickets, reports, settings, and operations.",
  viewer: "Game-only access. Play Jumper 3D without management controls.",
  engineer: "Full access, matching the Admin role for this demo.",
};

export function normalizeRole(role: unknown): AppRole {
  const normalized = String(role ?? "").trim().toLowerCase();
  return APP_ROLES.includes(normalized as AppRole)
    ? (normalized as AppRole)
    : "viewer";
}

export function isAdministrator(role: unknown) {
  const normalized = normalizeRole(role);
  return normalized === "admin" || normalized === "engineer";
}

export function isViewer(role: unknown) {
  return normalizeRole(role) === "viewer";
}
