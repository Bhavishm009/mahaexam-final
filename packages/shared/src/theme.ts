export interface BrandPalette {
  isDark: boolean;
  background: string;
  surface: string;
  surfaceRaised: string;
  surfaceMuted: string;
  foreground: string;
  mutedForeground: string;
  border: string;
  primary: string;
  primaryForeground: string;
  primarySoft: string;
  action: string;
  actionForeground: string;
  secondary: string;
  secondarySoft: string;
  success: string;
  successSoft: string;
  warning: string;
  warningSoft: string;
  danger: string;
  dangerSoft: string;
  shadow: string;
}

export const BRAND_CONFIG = {
  name: "MahaExam",
  taglineEn: "Maharashtra Govt CBT Prep",
  taglineMr: "महाराष्ट्र शासन स्पर्धा परीक्षा मंच",
  primaryHex: "#1E3A8A",
  actionHex: "#EA580C",
  darkBgHex: "#0B1120",
} as const;

export const MOTION_SPEC = {
  fastMs: 140,
  normalMs: 200,
  pressOpacity: 0.85,
} as const;

export const SAHYADRI_LIGHT: BrandPalette = {
  isDark: false,
  background: "#F8FAFC",
  surface: "#FFFFFF",
  surfaceRaised: "#FFFFFF",
  surfaceMuted: "#F1F5F9",
  foreground: "#0F172A",
  mutedForeground: "#475569",
  border: "#E2E8F0",
  primary: "#1E3A8A",
  primaryForeground: "#FFFFFF",
  primarySoft: "#EFF6FF",
  action: "#EA580C",
  actionForeground: "#FFFFFF",
  secondary: "#EA580C",
  secondarySoft: "#FFF7ED",
  success: "#059669",
  successSoft: "#ECFDF5",
  warning: "#D97706",
  warningSoft: "#FFFBEB",
  danger: "#DC2626",
  dangerSoft: "#FEF2F2",
  shadow: "#0F172A",
};

export const SAHYADRI_DARK: BrandPalette = {
  isDark: true,
  background: "#0B1120",
  surface: "#111C33",
  surfaceRaised: "#162442",
  surfaceMuted: "#1E293B",
  foreground: "#F8FAFC",
  mutedForeground: "#94A3B8",
  border: "#1E293B",
  primary: "#3B82F6",
  primaryForeground: "#FFFFFF",
  primarySoft: "rgba(59, 130, 246, 0.16)",
  action: "#F97316",
  actionForeground: "#FFFFFF",
  secondary: "#F97316",
  secondarySoft: "rgba(249, 115, 22, 0.16)",
  success: "#10B981",
  successSoft: "rgba(16, 185, 129, 0.16)",
  warning: "#F59E0B",
  warningSoft: "rgba(245, 158, 11, 0.16)",
  danger: "#F87171",
  dangerSoft: "rgba(248, 113, 113, 0.16)",
  shadow: "#000000",
};

export const SAHYADRI_CSS_VARS = {
  light: {
    "--background": "210 40% 98%",
    "--foreground": "222 47% 11%",
    "--card": "0 0% 100%",
    "--card-foreground": "222 47% 11%",
    "--popover": "0 0% 100%",
    "--popover-foreground": "222 47% 11%",
    "--primary": "224 64% 33%",
    "--primary-foreground": "0 0% 100%",
    "--secondary": "210 40% 96%",
    "--secondary-foreground": "222 47% 11%",
    "--muted": "210 40% 96%",
    "--muted-foreground": "215 19% 35%",
    "--accent": "21 90% 48%",
    "--accent-foreground": "0 0% 100%",
    "--destructive": "0 72% 51%",
    "--destructive-foreground": "0 0% 100%",
    "--border": "214 32% 91%",
    "--input": "214 32% 91%",
    "--ring": "224 64% 33%",
    "--radius": "0.875rem",
  },
  dark: {
    "--background": "222 47% 8%",
    "--foreground": "210 40% 98%",
    "--card": "221 50% 13%",
    "--card-foreground": "210 40% 98%",
    "--popover": "221 50% 13%",
    "--popover-foreground": "210 40% 98%",
    "--primary": "217 91% 60%",
    "--primary-foreground": "0 0% 100%",
    "--secondary": "217 33% 17%",
    "--secondary-foreground": "210 40% 98%",
    "--muted": "217 33% 17%",
    "--muted-foreground": "215 20% 65%",
    "--accent": "25 95% 53%",
    "--accent-foreground": "0 0% 100%",
    "--destructive": "0 63% 45%",
    "--destructive-foreground": "0 0% 100%",
    "--border": "217 33% 20%",
    "--input": "217 33% 20%",
    "--ring": "217 91% 60%",
  },
} as const;
