export type ThemeMode = "light" | "dark" | "system";

export type LayoutDensity =
  | "compact"
  | "comfortable"
  | "spacious";

export interface AppearanceSettings {
  theme: ThemeMode;
  accentColor: string;
  headerColor: string;
  sidebarColor: string;
  backgroundColor: string;
  textColor: string;
  headingColor: string;
  fontFamily: string;
  fontSize: number;
  layoutDensity: LayoutDensity;
  sidebarCollapsed: boolean;
  reducedMotion: boolean;
  highContrast: boolean;
}