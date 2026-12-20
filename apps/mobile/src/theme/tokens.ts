import { SAHYADRI_DARK, SAHYADRI_LIGHT } from "@mahaexam/shared";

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
  primary: SAHYADRI_LIGHT.primary,
  onPrimary: SAHYADRI_LIGHT.primaryForeground,
  primaryContainer: SAHYADRI_LIGHT.primarySoft,
  onPrimaryContainer: SAHYADRI_LIGHT.primary,
  secondary: SAHYADRI_LIGHT.action,
  secondaryContainer: SAHYADRI_LIGHT.secondarySoft,
  background: SAHYADRI_LIGHT.background,
  surface: SAHYADRI_LIGHT.surface,
  muted: SAHYADRI_LIGHT.surfaceMuted,
  foreground: SAHYADRI_LIGHT.foreground,
  mutedForeground: SAHYADRI_LIGHT.mutedForeground,
  border: SAHYADRI_LIGHT.border,
  shadow: SAHYADRI_LIGHT.shadow,
  success: SAHYADRI_LIGHT.success,
  warning: SAHYADRI_LIGHT.warning,
  danger: SAHYADRI_LIGHT.danger,
};

export const DarkPalette: ThemePalette = {
  isDark: true,
  primary: SAHYADRI_DARK.primary,
  onPrimary: SAHYADRI_DARK.primaryForeground,
  primaryContainer: SAHYADRI_DARK.primarySoft,
  onPrimaryContainer: SAHYADRI_DARK.foreground,
  secondary: SAHYADRI_DARK.action,
  secondaryContainer: SAHYADRI_DARK.secondarySoft,
  background: SAHYADRI_DARK.background,
  surface: SAHYADRI_DARK.surface,
  muted: SAHYADRI_DARK.surfaceMuted,
  foreground: SAHYADRI_DARK.foreground,
  mutedForeground: SAHYADRI_DARK.mutedForeground,
  border: SAHYADRI_DARK.border,
  shadow: SAHYADRI_DARK.shadow,
  success: SAHYADRI_DARK.success,
  warning: SAHYADRI_DARK.warning,
  danger: SAHYADRI_DARK.danger,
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
  lg: 16,
  xl: 20,
  xxl: 24,
  pill: 999,
} as const;
