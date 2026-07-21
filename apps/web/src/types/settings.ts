export type ThemeMode = "light" | "dark" | "system";
export type LayoutDensity = "compact" | "comfortable" | "spacious";
export type DateFormat = "DD/MM/YYYY" | "MM/DD/YYYY" | "YYYY-MM-DD";
export type TimeFormat = "12-hour" | "24-hour";
export type LandingPage = "/dashboard" | "/deployments" | "/incidents" | "/gameops";

export interface AppearanceSettings {
  theme: ThemeMode;
  accentColor: string;
  headerColor: string;
  sidebarColor: string;
  backgroundColor: string;
  surfaceColor: string;
  textColor: string;
  headingColor: string;
  fontFamily: string;
  fontSize: number;
  layoutDensity: LayoutDensity;
  sidebarCollapsed: boolean;
  reducedMotion: boolean;
  highContrast: boolean;
  roundedCorners: boolean;
}

export interface AccountSettings {
  displayName: string;
  timezone: string;
  dateFormat: DateFormat;
  timeFormat: TimeFormat;
  defaultLandingPage: LandingPage;
}

export interface DashboardSettings {
  refreshIntervalSeconds: number;
  showApiHealth: boolean;
  showUsers: boolean;
  showDeployments: boolean;
  showOpenTickets: boolean;
  showRecentActivity: boolean;
  showGameOps: boolean;
}

export interface TicketSettings {
  defaultStatus: "all" | "open" | "in_progress" | "resolved" | "closed";
  defaultPriority: "all" | "low" | "medium" | "high" | "critical";
  ticketsPerPage: number;
  autoRefresh: boolean;
  autoRefreshSeconds: number;
  assignedToMeOnly: boolean;
  showClosedTickets: boolean;
  confirmBeforeDelete: boolean;
}

export interface NotificationSettings {
  inAppNotifications: boolean;
  emailNotifications: boolean;
  ticketAssigned: boolean;
  ticketStatusChanged: boolean;
  deploymentFailed: boolean;
  criticalIncident: boolean;
  gameOpsAlerts: boolean;
  quietHoursEnabled: boolean;
  quietHoursStart: string;
  quietHoursEnd: string;
}

export interface AdministrationSettings {
  organisationName: string;
  applicationName: string;
  allowPublicSignup: boolean;
  requireAccountApproval: boolean;
  maintenanceMode: boolean;
  ticketPrefix: string;
  defaultUserRole: "user" | "viewer" | "engineer" | "admin";
  enableGameLauncher: boolean;
  enablePlayerReports: boolean;
  enableMatchmaking: boolean;
  enableAntiCheat: boolean;
  enableAnalytics: boolean;
}

export interface AppSettings {
  appearance: AppearanceSettings;
  account: AccountSettings;
  dashboard: DashboardSettings;
  tickets: TicketSettings;
  notifications: NotificationSettings;
  administration: AdministrationSettings;
}
