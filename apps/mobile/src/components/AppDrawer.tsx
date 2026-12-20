import React, { useEffect, useRef } from "react";
import {
  Animated,
  Easing,
  Modal,
  Pressable,
  ScrollView,
  Switch,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  Bell,
  BookOpen,
  Briefcase,
  Check,
  Download,
  Menu,
  LayoutDashboard,
  ShieldCheck,
  X,
} from "lucide-react-native";
import { useApp } from "../context/AppContext";

export type DrawerDestination = "jobs" | "blogs" | "notifications" | "updates" | "admin" | "portal";

export function AppDrawer({
  visible,
  onClose,
  onNavigate,
}: {
  visible: boolean;
  onClose: () => void;
  onNavigate: (destination: DrawerDestination) => void;
}) {
  const {
    palette,
    isMarathi,
    language,
    setLanguage,
    themeMode,
    setThemeMode,
    reducedMotion,
    setReducedMotion,
    unreadCount,
    user,
  } = useApp();
  const { width } = useWindowDimensions();
  const panelWidth = Math.min(272, Math.round(width * 0.72));
  const progress = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const animation = Animated.timing(progress, {
      toValue: visible ? 1 : 0,
      duration: reducedMotion ? 0 : 210,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    });
    animation.start();
    return () => animation.stop();
  }, [visible, reducedMotion, progress]);
  function dismiss() {
    Animated.timing(progress, {
      toValue: 0,
      duration: reducedMotion ? 0 : 160,
      easing: Easing.in(Easing.cubic),
      useNativeDriver: true,
    }).start(({ finished }) => {
      if (finished) onClose();
    });
  }
  const links = [
    { key: "blogs" as const, label: isMarathi ? "अभ्यास लेख" : "Blogs", icon: BookOpen },
    { key: "jobs" as const, label: isMarathi ? "भरती जाहिराती" : "Job alerts", icon: Briefcase },
    { key: "notifications" as const, label: isMarathi ? "सूचना" : "Notifications", icon: Bell },
    { key: "updates" as const, label: isMarathi ? "अ‍ॅप अपडेट्स" : "App updates", icon: Download },
    ...(user
      ? [
          {
            key: "portal" as const,
            label: isMarathi ? "पोर्टल पर्याय" : "Portal tools",
            icon: LayoutDashboard,
          },
        ]
      : []),
    ...(user?.role === "SUPER_ADMIN"
      ? [{ key: "admin" as const, label: "Admin console", icon: ShieldCheck }]
      : []),
  ];
  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      onRequestClose={dismiss}
      statusBarTranslucent
    >
      <View style={{ flex: 1 }}>
        <Animated.View
          style={{
            position: "absolute",
            top: 0,
            right: 0,
            bottom: 0,
            left: 0,
            backgroundColor: "rgba(0,0,0,0.32)",
            opacity: progress,
          }}
        >
          <Pressable accessibilityLabel="Close menu" onPress={dismiss} style={{ flex: 1 }} />
        </Animated.View>
        <Animated.View
          style={{
            width: panelWidth,
            height: "100%",
            backgroundColor: palette.isDark ? "rgba(24,32,48,0.86)" : "rgba(255,255,255,0.90)",
            borderTopRightRadius: 24,
            borderBottomRightRadius: 24,
            overflow: "hidden",
            borderRightWidth: 1,
            borderColor: palette.border,
            transform: [
              {
                translateX: progress.interpolate({
                  inputRange: [0, 1],
                  outputRange: [-panelWidth, 0],
                }),
              },
            ],
          }}
        >
          <SafeAreaView edges={["top", "bottom", "left"]} style={{ flex: 1 }}>
            <ScrollView contentContainerStyle={{ padding: 14, gap: 6 }}>
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  justifyContent: "space-between",
                  marginBottom: 12,
                }}
              >
                <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
                  <Menu size={20} color={palette.primary} />
                  <Text style={{ fontSize: 21, fontWeight: "800", color: palette.foreground }}>
                    {isMarathi ? "मेनू" : "Menu"}
                  </Text>
                </View>
                <Pressable
                  onPress={dismiss}
                  accessibilityLabel="Close menu"
                  style={{ width: 44, height: 44, alignItems: "center", justifyContent: "center" }}
                >
                  <X size={21} color={palette.foreground} />
                </Pressable>
              </View>
              {links.map(({ key, label, icon: Icon }) => (
                <Pressable
                  key={key}
                  onPress={() => onNavigate(key)}
                  style={({ pressed }) => ({
                    minHeight: 48,
                    flexDirection: "row",
                    alignItems: "center",
                    gap: 12,
                    borderRadius: 14,
                    paddingHorizontal: 12,
                    backgroundColor: pressed ? palette.primaryContainer : "transparent",
                  })}
                >
                  <Icon size={20} color={palette.primary} />
                  <Text
                    style={{ flex: 1, fontSize: 15, fontWeight: "700", color: palette.foreground }}
                  >
                    {label}
                  </Text>
                  {key === "notifications" && unreadCount > 0 ? (
                    <Text style={{ color: palette.primary, fontWeight: "800" }}>{unreadCount}</Text>
                  ) : null}
                </Pressable>
              ))}
              <View style={{ height: 1, backgroundColor: palette.border, marginVertical: 12 }} />
              <Text style={{ fontSize: 13, fontWeight: "800", color: palette.mutedForeground }}>
                {isMarathi ? "भाषा" : "Language"}
              </Text>
              <View style={{ flexDirection: "row", gap: 8 }}>
                {[
                  { value: "mr" as const, label: "मराठी" },
                  { value: "en" as const, label: "English" },
                ].map((option) => {
                  const selected = language === option.value;
                  return (
                    <Pressable
                      key={option.value}
                      onPress={() => setLanguage(option.value)}
                      accessibilityRole="radio"
                      accessibilityState={{ checked: selected }}
                      style={{
                        flex: 1,
                        minHeight: 44,
                        borderRadius: 12,
                        borderWidth: 1,
                        borderColor: selected ? palette.primary : palette.border,
                        backgroundColor: selected ? palette.primaryContainer : "transparent",
                        flexDirection: "row",
                        alignItems: "center",
                        justifyContent: "center",
                        gap: 5,
                      }}
                    >
                      {selected ? <Check size={15} color={palette.primary} /> : null}
                      <Text
                        style={{
                          fontWeight: "700",
                          color: selected ? palette.primary : palette.foreground,
                        }}
                      >
                        {option.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
              <Text
                style={{
                  fontSize: 13,
                  fontWeight: "800",
                  color: palette.mutedForeground,
                  marginTop: 12,
                }}
              >
                {isMarathi ? "थीम" : "Theme"}
              </Text>
              <View style={{ flexDirection: "row", gap: 6 }}>
                {(["LIGHT", "DARK", "SYSTEM"] as const).map((mode) => {
                  const selected = themeMode === mode;
                  return (
                    <Pressable
                      key={mode}
                      onPress={() => setThemeMode(mode)}
                      accessibilityRole="radio"
                      accessibilityState={{ checked: selected }}
                      style={{
                        flex: 1,
                        minHeight: 44,
                        borderRadius: 12,
                        borderWidth: 1,
                        borderColor: selected ? palette.primary : palette.border,
                        backgroundColor: selected ? palette.primaryContainer : "transparent",
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      <Text
                        style={{
                          fontWeight: "700",
                          fontSize: 13,
                          color: selected ? palette.primary : palette.foreground,
                        }}
                      >
                        {mode === "LIGHT"
                          ? isMarathi
                            ? "उजळ"
                            : "Light"
                          : mode === "DARK"
                            ? isMarathi
                              ? "गडद"
                              : "Dark"
                            : isMarathi
                              ? "स्वयंचलित"
                              : "Auto"}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  justifyContent: "space-between",
                  marginTop: 8,
                }}
              >
                <Text style={{ color: palette.foreground, fontWeight: "700" }}>
                  {isMarathi ? "कमी अ‍ॅनिमेशन" : "Reduced motion"}
                </Text>
                <Switch value={reducedMotion} onValueChange={setReducedMotion} />
              </View>
            </ScrollView>
          </SafeAreaView>
        </Animated.View>
      </View>
    </Modal>
  );
}
