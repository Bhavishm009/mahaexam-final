import React, { useEffect } from "react";
import { BackHandler, Image, Pressable, Text, View } from "react-native";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import {
  ArrowLeft,
  Bell,
  BookOpen,
  Briefcase,
  ClipboardList,
  Home,
  ShieldCheck,
  User,
} from "lucide-react-native";
import { AppProvider, useApp } from "./src/context/AppContext";
import { AnimatedTabBar, type TabDef } from "./src/components/ClayUI";
import { AuthScreen, SplashScreen } from "./src/screens/AuthScreen";
import { HomeScreen } from "./src/screens/HomeScreen";
import { ExamsScreen } from "./src/screens/ExamsScreen";
import { AttemptScreen } from "./src/screens/AttemptScreen";
import { ResultsScreen } from "./src/screens/ResultsScreen";
import { JobsAndBlogsScreen, NotificationsScreen } from "./src/screens/JobsAndAlertsScreen";
import { ProfileScreen } from "./src/screens/ProfileScreen";
import { AdminScreen } from "./src/screens/AdminScreen";

const BRAND_ICON = require("./assets/icon.png");

function MainShell() {
  const {
    booting,
    isLoggedIn,
    activeAttempt,
    activeTab,
    setActiveTab,
    unreadCount,
    user,
    palette,
    isMarathi,
  } = useApp();

  // Respect Android hardware Back button across sub-views and tabs
  useEffect(() => {
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      if (!isLoggedIn || activeAttempt) return false;
      if (activeTab !== "home") {
        setActiveTab("home");
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [isLoggedIn, activeAttempt, activeTab, setActiveTab]);

  if (booting) {
    return (
      <>
        <StatusBar style="light" />
        <SplashScreen />
      </>
    );
  }

  if (!isLoggedIn) {
    return (
      <>
        <StatusBar style={palette.isDark ? "light" : "dark"} />
        <AuthScreen />
      </>
    );
  }

  if (activeAttempt) {
    return (
      <>
        <StatusBar style={palette.isDark ? "light" : "dark"} />
        <AttemptScreen />
      </>
    );
  }

  // Clean 4-tab primary bottom bar
  const tabs: TabDef[] = [
    {
      key: "home",
      labelEn: "Home",
      labelMr: "मुख्यपृष्ठ",
      icon: (c, s) => <Home color={c} size={s} />,
    },
    {
      key: "exams",
      labelEn: "Exams",
      labelMr: "परीक्षा",
      icon: (c, s) => <BookOpen color={c} size={s} />,
    },
    {
      key: "results",
      labelEn: "Results",
      labelMr: "निकाल",
      icon: (c, s) => <ClipboardList color={c} size={s} />,
    },
    {
      key: "profile",
      labelEn: "Profile",
      labelMr: "प्रोफाइल",
      icon: (c, s) => <User color={c} size={s} />,
    },
  ];

  const isSubView = activeTab === "jobs" || activeTab === "notifications" || activeTab === "admin";
  const subTitle =
    activeTab === "jobs"
      ? isMarathi
        ? "भरती जाहिराती व लेख"
        : "Job Alerts & Guides"
      : activeTab === "notifications"
        ? isMarathi
          ? "सूचना (Notifications)"
          : "Notifications"
        : isMarathi
          ? "अ‍ॅडमिन कन्सोल"
          : "Admin Console";

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: palette.background }} edges={["top"]}>
      <StatusBar style={palette.isDark ? "light" : "dark"} />

      {/* Crisp Top AppBar */}
      <View
        style={{
          height: 56,
          paddingHorizontal: 16,
          backgroundColor: palette.surface,
          borderBottomWidth: 1,
          borderColor: palette.border,
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        {isSubView ? (
          <Pressable
            onPress={() => setActiveTab("home")}
            accessibilityLabel="Back to Home"
            style={{
              minHeight: 44,
              flexDirection: "row",
              alignItems: "center",
              gap: 10,
              paddingRight: 12,
            }}
          >
            <ArrowLeft size={21} color={palette.foreground} />
            <Text style={{ fontSize: 17, fontWeight: "800", color: palette.foreground }}>
              {subTitle}
            </Text>
          </Pressable>
        ) : (
          <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
            <Image
              source={BRAND_ICON}
              style={{ width: 32, height: 32, borderRadius: 9 }}
              resizeMode="cover"
            />
            <Text style={{ fontSize: 18, fontWeight: "800", color: palette.foreground }}>
              Maha<Text style={{ color: palette.secondary }}>Exam</Text>
            </Text>
          </View>
        )}

        <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
          {user?.role === "SUPER_ADMIN" ? (
            <Pressable
              onPress={() => setActiveTab(activeTab === "admin" ? "home" : "admin")}
              accessibilityLabel="Admin Console"
              style={{
                width: 44,
                height: 44,
                borderRadius: 12,
                backgroundColor: activeTab === "admin" ? palette.secondaryContainer : "transparent",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <ShieldCheck
                size={21}
                color={activeTab === "admin" ? palette.secondary : palette.mutedForeground}
              />
            </Pressable>
          ) : null}

          <Pressable
            onPress={() => setActiveTab(activeTab === "jobs" ? "home" : "jobs")}
            accessibilityLabel="Job Alerts and Guides"
            style={{
              width: 44,
              height: 44,
              borderRadius: 12,
              backgroundColor: activeTab === "jobs" ? palette.primaryContainer : "transparent",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Briefcase
              size={20}
              color={activeTab === "jobs" ? palette.primary : palette.mutedForeground}
            />
          </Pressable>

          <Pressable
            onPress={() => setActiveTab(activeTab === "notifications" ? "home" : "notifications")}
            accessibilityLabel="Notifications"
            style={{
              width: 44,
              height: 44,
              borderRadius: 12,
              backgroundColor:
                activeTab === "notifications" ? palette.primaryContainer : "transparent",
              alignItems: "center",
              justifyContent: "center",
              position: "relative",
            }}
          >
            <Bell
              size={20}
              color={activeTab === "notifications" ? palette.primary : palette.mutedForeground}
            />
            {unreadCount > 0 ? (
              <View
                style={{
                  position: "absolute",
                  top: 7,
                  right: 7,
                  minWidth: 16,
                  height: 16,
                  borderRadius: 8,
                  backgroundColor: palette.secondary,
                  alignItems: "center",
                  justifyContent: "center",
                  paddingHorizontal: 3,
                }}
              >
                <Text style={{ color: "#FFFFFF", fontSize: 10, fontWeight: "800" }}>
                  {unreadCount > 9 ? "9+" : unreadCount}
                </Text>
              </View>
            ) : null}
          </Pressable>
        </View>
      </View>

      <View style={{ flex: 1 }}>
        {activeTab === "home" && <HomeScreen />}
        {activeTab === "exams" && <ExamsScreen />}
        {activeTab === "results" && <ResultsScreen />}
        {activeTab === "jobs" && <JobsAndBlogsScreen />}
        {activeTab === "notifications" && <NotificationsScreen />}
        {activeTab === "profile" && <ProfileScreen />}
        {activeTab === "admin" && <AdminScreen />}
      </View>

      <SafeAreaView edges={["bottom"]} style={{ backgroundColor: palette.surface }}>
        <AnimatedTabBar
          tabs={tabs}
          activeTab={isSubView ? "home" : activeTab}
          onSelect={setActiveTab}
        />
      </SafeAreaView>
    </SafeAreaView>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <AppProvider>
        <MainShell />
      </AppProvider>
    </SafeAreaProvider>
  );
}
