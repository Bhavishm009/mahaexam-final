export interface ThemePalette {
  isDark: boolean;
  primary: string;
  onPrimary: string;
  primaryContainer: string;
  onPrimaryContainer: string;
  secondary: string;
  secondaryContainer: string;
  background: string;
  surface: string;
  muted: string;
  foreground: string;
  mutedForeground: string;
  border: string;
  shadow: string;
  success: string;
  warning: string;
  danger: string;
}

export const LightPalette: ThemePalette = {
  isDark: false,
  primary: "#4F46E5",
  onPrimary: "#FFFFFF",
  primaryContainer: "#E0E7FF",
  onPrimaryContainer: "#3730A3",
  secondary: "#EA580C",
  secondaryContainer: "#FFEDD5",
  background: "#EEF2FF",
  surface: "#FFFFFF",
  muted: "#E2E8F0",
  foreground: "#1E1B4B",
  mutedForeground: "#475569",
  border: "#C7D2FE",
  shadow: "#4F46E5",
  success: "#059669",
  warning: "#D97706",
  danger: "#DC2626",
};

export const DarkPalette: ThemePalette = {
  isDark: true,
  primary: "#818CF8",
  onPrimary: "#0F172A",
  primaryContainer: "#312E81",
  onPrimaryContainer: "#E0E7FF",
  secondary: "#FB923C",
  secondaryContainer: "#7C2D12",
  background: "#0B1120",
  surface: "#162033",
  muted: "#1E293B",
  foreground: "#F1F5F9",
  mutedForeground: "#94A3B8",
  border: "#334155",
  shadow: "#000000",
  success: "#34D399",
  warning: "#FBBF24",
  danger: "#F87171",
};

export const SPACING = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
} as const;

export const RADIUS = {
  sm: 10,
  md: 14,
  lg: 18,
  xl: 22,
  xxl: 26,
  pill: 999,
} as const;
