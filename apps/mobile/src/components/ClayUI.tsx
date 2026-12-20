import React, { useEffect } from "react";
import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from "react-native";
import Animated, {
  FadeInDown,
  useAnimatedProps,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import * as Haptics from "expo-haptics";
import Svg, { Circle } from "react-native-svg";
import { Lock } from "lucide-react-native";
import { useApp, type MainTab } from "../context/AppContext";
import { RADIUS, SPACING } from "../theme/tokens";

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);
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
  const { palette, reducedMotion } = useApp();
  const scale = useSharedValue(1);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const cardStyle: ViewStyle = {
    backgroundColor: backgroundColor || palette.surface,
    borderColor: borderColor || palette.border,
    borderWidth: 1.5,
    borderRadius: RADIUS.xl,
    padding,
    shadowColor: palette.shadow,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: palette.isDark ? 0.25 : 0.1,
    shadowRadius: 12,
    elevation: 4,
  };

  if (!onPress) {
    return <View style={[cardStyle, style]}>{children}</View>;
  }

  return (
    <AnimatedPressable
      onPress={() => {
        Haptics.selectionAsync().catch(() => {});
        onPress();
      }}
      onPressIn={() => {
        if (!reducedMotion) scale.value = withSpring(0.97, { damping: 14, stiffness: 260 });
      }}
      onPressOut={() => {
        if (!reducedMotion) scale.value = withSpring(1, { damping: 12, stiffness: 220 });
      }}
      style={[cardStyle, animStyle, style]}
    >
      {children}
    </AnimatedPressable>
  );
}

export function ClayButton({
  title,
  onPress,
  icon,
  color,
  disabled = false,
  style,
}: {
  title: string;
  onPress: () => void;
  icon?: React.ReactNode;
  color?: string;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const { palette, reducedMotion } = useApp();
  const scale = useSharedValue(1);
  const animStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  const bg = disabled ? palette.muted : color || palette.primary;

  return (
    <AnimatedPressable
      disabled={disabled}
      onPress={() => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
        onPress();
      }}
      onPressIn={() => {
        if (!reducedMotion && !disabled) scale.value = withSpring(0.96, { damping: 14 });
      }}
      onPressOut={() => {
        if (!reducedMotion) scale.value = withSpring(1, { damping: 12 });
      }}
      style={[
        {
          minHeight: 50,
          borderRadius: RADIUS.lg,
          backgroundColor: bg,
          paddingHorizontal: 18,
          paddingVertical: 12,
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "center",
          shadowColor: bg,
          shadowOffset: { width: 0, height: 5 },
          shadowOpacity: disabled ? 0 : 0.25,
          shadowRadius: 8,
          elevation: disabled ? 0 : 4,
          gap: 8,
        },
        animStyle,
        style,
      ]}
    >
      {icon}
      <Text
        style={{
          color: disabled ? palette.mutedForeground : "#FFFFFF",
          fontSize: 15,
          fontWeight: "800",
        }}
      >
        {title}
      </Text>
    </AnimatedPressable>
  );
}

export function AnimatedStagger({ index, children }: { index: number; children: React.ReactNode }) {
  const { reducedMotion } = useApp();
  if (reducedMotion) return <>{children}</>;
  return (
    <Animated.View
      entering={FadeInDown.delay(Math.min(index, 8) * 45)
        .springify()
        .damping(16)}
    >
      {children}
    </Animated.View>
  );
}

export function AnimatedLiveBadge({ label = "LIVE", color }: { label?: string; color?: string }) {
  const { palette, reducedMotion } = useApp();
  const c = color || palette.success;
  const opacity = useSharedValue(1);

  useEffect(() => {
    if (!reducedMotion) {
      opacity.value = withRepeat(withTiming(0.3, { duration: 850 }), -1, true);
    }
  }, [reducedMotion, opacity]);

  const dotStyle = useAnimatedStyle(() => ({ opacity: opacity.value }));

  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: RADIUS.pill,
        backgroundColor: `${c}20`,
        borderWidth: 1,
        borderColor: `${c}55`,
        gap: 6,
      }}
    >
      <Animated.View
        style={[{ width: 7, height: 7, borderRadius: 4, backgroundColor: c }, dotStyle]}
      />
      <Text style={{ color: c, fontSize: 11, fontWeight: "800" }}>{label}</Text>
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
    progress.value = reducedMotion ? clamped : withTiming(clamped, { duration: 950 });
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
        <Text style={{ fontSize: 26, fontWeight: "900", color: palette.foreground }}>
          {scoreText}
        </Text>
        <Text style={{ fontSize: 12, fontWeight: "700", color: palette.mutedForeground }}>
          {subtitle}
        </Text>
      </View>
    </View>
  );
}

export function ShimmerBox({ height = 96 }: { height?: number }) {
  const { palette, reducedMotion } = useApp();
  const alpha = useSharedValue(0.45);
  useEffect(() => {
    if (!reducedMotion) {
      alpha.value = withRepeat(withTiming(0.9, { duration: 800 }), -1, true);
    }
  }, [alpha, reducedMotion]);
  const animStyle = useAnimatedStyle(() => ({ opacity: alpha.value }));
  return (
    <Animated.View
      style={[
        {
          height,
          borderRadius: RADIUS.xl,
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
  const { can, user, palette, isMarathi } = useApp();
  if (can(permission)) return <>{children}</>;

  return (
    <ClayCard>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
        <Lock size={22} color={palette.danger} />
        <View style={{ flex: 1 }}>
          <Text style={{ color: palette.foreground, fontWeight: "800", fontSize: 15 }}>
            {isMarathi ? "प्रवेश मर्यादित" : "Permission Required"}
          </Text>
          <Text style={{ color: palette.mutedForeground, fontSize: 13, marginTop: 2 }}>
            {isMarathi
              ? `तुमच्या भूमिकेसाठी (${user?.role || "STUDENT"}) '${permission}' परवानगी आवश्यक आहे.`
              : `Your role (${user?.role || "STUDENT"}) lacks '${permission}' access.`}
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
        flexDirection: "row",
        backgroundColor: palette.surface,
        borderTopWidth: 1.5,
        borderColor: palette.border,
        paddingTop: 8,
        paddingBottom: 10,
        paddingHorizontal: 6,
        shadowColor: "#000",
        shadowOffset: { width: 0, height: -4 },
        shadowOpacity: 0.08,
        shadowRadius: 10,
        elevation: 12,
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
            style={{
              flex: 1,
              minHeight: 50,
              alignItems: "center",
              justifyContent: "center",
              gap: 3,
            }}
          >
            <View
              style={{
                paddingHorizontal: active ? 16 : 10,
                paddingVertical: 5,
                borderRadius: RADIUS.pill,
                backgroundColor: active ? palette.primaryContainer : "transparent",
                position: "relative",
              }}
            >
              {tab.icon(color, 20)}
              {tab.badge && tab.badge > 0 ? (
                <View
                  style={{
                    position: "absolute",
                    top: -2,
                    right: 2,
                    minWidth: 16,
                    height: 16,
                    borderRadius: 8,
                    backgroundColor: palette.secondary,
                    alignItems: "center",
                    justifyContent: "center",
                    paddingHorizontal: 3,
                  }}
                >
                  <Text style={{ color: "#fff", fontSize: 10, fontWeight: "800" }}>
                    {tab.badge > 9 ? "9+" : tab.badge}
                  </Text>
                </View>
              ) : null}
            </View>
            <Text
              numberOfLines={1}
              style={{
                fontSize: 11,
                fontWeight: active ? "800" : "600",
                color,
              }}
            >
              {isMarathi ? tab.labelMr : tab.labelEn}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
