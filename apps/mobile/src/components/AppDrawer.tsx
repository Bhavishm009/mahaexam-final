import React, { useEffect, useRef } from "react";
import {
  Animated,
  Easing,
  Pressable,
  ScrollView,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import {
  BarChart3,
  Bell,
  BookOpen,
  Briefcase,
  Building2,
  ClipboardList,
  CreditCard,
  LayoutDashboard,
  Settings,
  User,
} from "lucide-react-native";
import { useApp } from "../context/AppContext";
import { BrandMark } from "./AppHeader";
import { toolIcons, toolLabels, toolsForRole, type ToolKey } from "../services/workspace-tools";

export type DrawerDestination =
  | "workspace"
  | "jobs"
  | "blogs"
  | "notifications"
  | "settings"
  | "academy"
  | "profile"
  | "portal"
  | "exams"
  | "results"
  | "insights"
  | "payments";

export function AppDrawer({
  visible,
  onClose,
  onNavigate,
}: {
  visible: boolean;
  onClose: () => void;
  onNavigate: (destination: DrawerDestination, tool?: ToolKey) => void;
}) {
  const { palette, isMarathi, user, reducedMotion, unreadCount } = useApp();
  const { width } = useWindowDimensions();
  const panelWidth = Math.min(260, Math.max(180, Math.round(width * 0.54)), width * 0.8);
  const progress = useRef(new Animated.Value(0)).current;
  const [mounted, setMounted] = React.useState(visible);
  useEffect(() => {
    if (visible) setMounted(true);
    const animation = Animated.timing(progress, {
      toValue: visible ? 1 : 0,
      duration: reducedMotion ? 0 : 200,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    });
    animation.start(({ finished }) => {
      if (finished && !visible) setMounted(false);
    });
    return () => animation.stop();
  }, [visible, reducedMotion, progress]);
  const staffTools = toolsForRole(user?.role);
  const links = [
    ...(!staffTools.length
      ? [
          {
            key: "blogs" as const,
            label: isMarathi ? "अभ्यास लेख" : "Study guides",
            icon: BookOpen,
          },
          {
            key: "jobs" as const,
            label: isMarathi ? "भरती जाहिराती" : "Job alerts",
            icon: Briefcase,
          },
          ...(user?.role === "STUDENT"
            ? [
                {
                  key: "academy" as const,
                  label: isMarathi ? "माझी अकॅडेमी" : "My academy",
                  icon: Building2,
                },
                { key: "exams" as const, label: isMarathi ? "परीक्षा" : "Exams", icon: BookOpen },
                {
                  key: "results" as const,
                  label: isMarathi ? "निकाल" : "Results",
                  icon: ClipboardList,
                },
                {
                  key: "insights" as const,
                  label: isMarathi ? "प्रगती व रँक" : "Progress & ranks",
                  icon: BarChart3,
                },
                {
                  key: "payments" as const,
                  label: isMarathi ? "माझे पेमेंट्स" : "My payments",
                  icon: CreditCard,
                },
              ]
            : []),
        ]
      : []),
    { key: "notifications" as const, label: isMarathi ? "सूचना" : "Notifications", icon: Bell },
    { key: "profile" as const, label: isMarathi ? "प्रोफाइल" : "Profile", icon: User },
    { key: "settings" as const, label: isMarathi ? "सेटिंग्ज" : "Settings", icon: Settings },
  ];
  const itemStyle = {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    minHeight: 48,
    gap: 10,
    paddingHorizontal: 4,
    borderRadius: 12,
  };
  if (!mounted && !visible) return null;
  return (
    <View
      style={{
        position: "absolute",
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        zIndex: 20,
        elevation: 8,
      }}
    >
      <Animated.View
        style={{
          position: "absolute",
          top: 0,
          right: 0,
          bottom: 0,
          left: 0,
          backgroundColor: "#000",
          opacity: progress.interpolate({ inputRange: [0, 1], outputRange: [0, 0.6] }),
        }}
      />
      <Pressable
        accessibilityLabel="Close menu"
        onPress={onClose}
        style={{ position: "absolute", top: 0, right: 0, bottom: 0, left: 0 }}
      />
      <Animated.View
        style={{
          width: panelWidth,
          flex: 1,
          backgroundColor: palette.isDark ? "#182438" : "#FFFFFF",
          transform: [
            {
              translateX: progress.interpolate({
                inputRange: [0, 1],
                outputRange: [-panelWidth, 0],
              }),
            },
          ],
          borderTopRightRadius: 18,
          overflow: "hidden",
        }}
      >
        <View style={{ flex: 1 }} accessibilityViewIsModal>
          <View
            style={{
              height: 56,
              paddingHorizontal: 16,
              justifyContent: "center",
              marginBottom: 12,
            }}
          >
            <BrandMark />
          </View>
          <ScrollView
            style={{ flex: 1 }}
            contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 12, gap: 2 }}
          >
            {!!staffTools.length && (
              <Pressable onPress={() => onNavigate("workspace")} style={itemStyle}>
                <LayoutDashboard size={20} color={palette.primary} />
                <Text style={{ flex: 1, color: palette.foreground, fontWeight: "800" }}>
                  {isMarathi ? "कार्यपटल" : "Workspace"}
                </Text>
              </Pressable>
            )}
            {!!staffTools.length && (
              <>
                {staffTools.map((tool) => (
                  <Pressable
                    key={tool}
                    onPress={() => onNavigate("portal", tool)}
                    style={itemStyle}
                  >
                    {React.createElement(toolIcons[tool], { size: 20, color: palette.primary })}
                    <Text style={{ flex: 1, color: palette.foreground, fontWeight: "700" }}>
                      {toolLabels[tool][isMarathi ? 1 : 0]}
                    </Text>
                  </Pressable>
                ))}
              </>
            )}
            {links
              .filter(({ key }) => key !== "profile" && key !== "settings")
              .map(({ key, label, icon: Icon }) => (
                <Pressable key={key} onPress={() => onNavigate(key)} style={itemStyle}>
                  <Icon size={20} color={palette.primary} />
                  <Text style={{ flex: 1, color: palette.foreground, fontWeight: "700" }}>
                    {label}
                  </Text>
                  {key === "notifications" && unreadCount > 0 && (
                    <Text style={{ color: palette.primary, fontWeight: "800" }}>{unreadCount}</Text>
                  )}
                </Pressable>
              ))}
          </ScrollView>
          <View style={{ paddingHorizontal: 16, paddingBottom: 12, paddingTop: 6 }}>
            {links
              .filter(({ key }) => key === "profile" || key === "settings")
              .map(({ key, label, icon: Icon }) => (
                <Pressable key={key} onPress={() => onNavigate(key)} style={itemStyle}>
                  <Icon size={20} color={palette.mutedForeground} />
                  <Text style={{ flex: 1, color: palette.foreground, fontWeight: "600" }}>
                    {label}
                  </Text>
                </Pressable>
              ))}
          </View>
        </View>
      </Animated.View>
    </View>
  );
}
