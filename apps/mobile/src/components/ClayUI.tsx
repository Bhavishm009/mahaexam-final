import React, { useEffect } from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import Animated, {
  useAnimatedProps,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from "react-native-reanimated";
import * as Haptics from "expo-haptics";
import Svg, { Circle } from "react-native-svg";
import { Lock } from "lucide-react-native";
import { MOTION_SPEC } from "@mahaexam/shared";
import { useApp, type MainTab } from "../context/AppContext";
import { RADIUS, SPACING } from "../theme/tokens";

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

export function ClayCard({
  children,
  onPress,
  style,
  backgroundColor,
  borderColor,
  padding = SPACING.lg,
}: {
  children: React.ReactNode;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
  backgroundColor?: string;
  borderColor?: string;
  padding?: number;
}) {
  const { palette } = useApp();
  const cardStyle: ViewStyle = {
    backgroundColor: backgroundColor || palette.surface,
    borderColor: borderColor || palette.border,
    borderWidth: 1,
    borderRadius: RADIUS.lg,
    padding,
    shadowColor: palette.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: palette.isDark ? 0.2 : 0.05,
    shadowRadius: 6,
    elevation: 2,
  };

  if (!onPress) {
    return <View style={[cardStyle, style]}>{children}</View>;
  }

  return (
    <Pressable
      onPress={() => {
        Haptics.selectionAsync().catch(() => {});
        onPress();
      }}
      android_ripple={{ color: `${palette.primary}14` }}
      style={({ pressed }) => [
        cardStyle,
        pressed ? { opacity: MOTION_SPEC.pressOpacity } : null,
        style,
      ]}
    >
      {children}
    </Pressable>
  );
}

export function ClayButton({
  title,
  onPress,
  icon,
  color,
  disabled = false,
  loading = false,
  style,
}: {
  title: string;
  onPress: () => void;
  icon?: React.ReactNode;
  color?: string;
  disabled?: boolean;
  loading?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const { palette } = useApp();
  const isDisabled = disabled || loading;
  const bg = isDisabled ? palette.muted : color || palette.primary;

  return (
    <Pressable
      disabled={isDisabled}
      onPress={() => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
        onPress();
      }}
      android_ripple={{ color: "rgba(255,255,255,0.2)" }}
      style={({ pressed }) => [
        {
          minHeight: 48,
          borderRadius: RADIUS.md,
          backgroundColor: bg,
          paddingHorizontal: 18,
          paddingVertical: 12,
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "center",
          shadowColor: palette.shadow,
          shadowOffset: { width: 0, height: 2 },
          shadowOpacity: isDisabled ? 0 : 0.12,
          shadowRadius: 4,
          elevation: isDisabled ? 0 : 2,
          gap: 8,
        },
        pressed && !isDisabled ? { opacity: MOTION_SPEC.pressOpacity } : null,
        style,
      ]}
    >
      {loading ? <ActivityIndicator size="small" color={palette.mutedForeground} /> : icon}
      <Text
        numberOfLines={1}
        style={{
          color: isDisabled ? palette.mutedForeground : "#FFFFFF",
          fontSize: 15,
          fontWeight: "700",
        }}
      >
        {title}
      </Text>
    </Pressable>
  );
}

export function AnimatedStagger({ children }: { index: number; children: React.ReactNode }) {
  return <>{children}</>;
}

export function AnimatedLiveBadge({ label = "LIVE", color }: { label?: string; color?: string }) {
  const { palette } = useApp();
  const c = color || palette.success;

  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: RADIUS.pill,
        backgroundColor: `${c}18`,
        borderWidth: 1,
        borderColor: `${c}40`,
        gap: 6,
      }}
    >
      <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: c }} />
      <Text style={{ color: c, fontSize: 11, fontWeight: "700" }}>{label}</Text>
    </View>
  );
}

export function CircularGauge({
  percentage,
  scoreText,
  subtitle,
  size = 148,
}: {
  percentage: number;
  scoreText: string;
  subtitle: string;
  size?: number;
}) {
  const { palette, reducedMotion } = useApp();
  const radius = (size - 16) / 2;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, percentage));
  const progress = useSharedValue(reducedMotion ? clamped : 0);

  useEffect(() => {
    progress.value = reducedMotion ? clamped : withTiming(clamped, { duration: 450 });
  }, [clamped, reducedMotion, progress]);

  const strokeColor =
    clamped >= 70 ? palette.success : clamped >= 40 ? palette.primary : palette.danger;

  const animatedProps = useAnimatedProps(() => ({
    strokeDashoffset: circumference - (circumference * progress.value) / 100,
  }));

  return (
    <View style={{ width: size, height: size, alignItems: "center", justifyContent: "center" }}>
      <Svg width={size} height={size} style={{ transform: [{ rotate: "-90deg" }] }}>
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={palette.border}
          strokeWidth={12}
          fill="none"
        />
        <AnimatedCircle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={strokeColor}
          strokeWidth={12}
          strokeDasharray={`${circumference}`}
          strokeLinecap="round"
          fill="none"
          animatedProps={animatedProps}
        />
      </Svg>
      <View style={[StyleSheet.absoluteFill, { alignItems: "center", justifyContent: "center" }]}>
        <Text style={{ fontSize: 26, fontWeight: "800", color: palette.foreground }}>
          {scoreText}
        </Text>
        <Text style={{ fontSize: 12, fontWeight: "600", color: palette.mutedForeground }}>
          {subtitle}
        </Text>
      </View>
    </View>
  );
}

export function ShimmerBox({ height = 96 }: { height?: number }) {
  const { palette, reducedMotion } = useApp();
  const alpha = useSharedValue(0.55);
  useEffect(() => {
    if (!reducedMotion) {
      alpha.value = withRepeat(withTiming(0.85, { duration: 900 }), -1, true);
    }
  }, [alpha, reducedMotion]);
  const animStyle = useAnimatedStyle(() => ({ opacity: alpha.value }));
  return (
    <Animated.View
      style={[
        {
          height,
          borderRadius: RADIUS.lg,
          backgroundColor: palette.muted,
          borderWidth: 1,
          borderColor: palette.border,
        },
        animStyle,
      ]}
    />
  );
}

export function PermissionGate({
  permission,
  children,
}: {
  permission: string;
  children: React.ReactNode;
}) {
  const { can, palette, isMarathi } = useApp();
  if (can(permission)) return <>{children}</>;

  return (
    <ClayCard>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
        <Lock size={22} color={palette.danger} />
        <View style={{ flex: 1 }}>
          <Text style={{ color: palette.foreground, fontWeight: "800", fontSize: 15 }}>
            {isMarathi ? "प्रवेश मर्यादित" : "Restricted Access"}
          </Text>
          <Text style={{ color: palette.mutedForeground, fontSize: 13, marginTop: 2 }}>
            {isMarathi
              ? "ही सुविधा फक्त अधिकृत प्रशासकांसाठी उपलब्ध आहे."
              : "This section is restricted to authorized administrators."}
          </Text>
        </View>
      </View>
    </ClayCard>
  );
}

export interface TabDef {
  key: MainTab;
  labelEn: string;
  labelMr: string;
  icon: (color: string, size: number) => React.ReactNode;
  badge?: number;
}

export function AnimatedTabBar({
  tabs,
  activeTab,
  onSelect,
}: {
  tabs: TabDef[];
  activeTab: MainTab;
  onSelect: (key: MainTab) => void;
}) {
  const { palette, isMarathi } = useApp();

  return (
    <View
      style={{
        paddingHorizontal: 12,
        paddingTop: 6,
        paddingBottom: 6,
        backgroundColor: "transparent",
      }}
    >
      <View
        style={{
          flexDirection: "row",
          backgroundColor: palette.isDark ? "rgba(24,32,48,0.86)" : "rgba(255,255,255,0.86)",
          borderWidth: 1,
          borderColor: palette.isDark ? "rgba(255,255,255,0.12)" : "rgba(30,50,80,0.12)",
          borderRadius: 24,
          padding: 5,
          shadowColor: palette.shadow,
          shadowOffset: { width: 0, height: 3 },
          shadowOpacity: palette.isDark ? 0.22 : 0.09,
          shadowRadius: 8,
          elevation: 4,
        }}
      >
        {tabs.map((tab) => {
          const active = tab.key === activeTab;
          const color = active ? palette.primary : palette.mutedForeground;
          return (
            <Pressable
              key={tab.key}
              onPress={() => {
                Haptics.selectionAsync().catch(() => {});
                onSelect(tab.key);
              }}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
              style={({ pressed }) => ({
                flex: 1,
                minHeight: 54,
                alignItems: "center",
                justifyContent: "center",
                gap: 1,
                borderRadius: 19,
                opacity: pressed ? 0.75 : 1,
              })}
            >
              <View
                style={{
                  width: 28,
                  height: 26,
                  alignItems: "center",
                  justifyContent: "center",
                  backgroundColor: "transparent",
                }}
              >
                {tab.icon(color, 21)}
                {tab.badge && tab.badge > 0 ? (
                  <View
                    style={{
                      position: "absolute",
                      top: 0,
                      right: 1,
                      minWidth: 15,
                      height: 15,
                      borderRadius: 8,
                      backgroundColor: palette.secondary,
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    <Text style={{ color: "#FFFFFF", fontSize: 9, fontWeight: "800" }}>
                      {tab.badge > 9 ? "9+" : tab.badge}
                    </Text>
                  </View>
                ) : null}
              </View>
              <Text
                numberOfLines={1}
                style={{ fontSize: 11, fontWeight: active ? "800" : "600", color }}
              >
                {isMarathi ? tab.labelMr : tab.labelEn}
              </Text>
              <View
                style={{
                  width: 14,
                  height: 3,
                  borderRadius: 2,
                  backgroundColor: active ? palette.primary : "transparent",
                }}
              />
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
